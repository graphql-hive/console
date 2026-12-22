import { Injectable, Scope } from 'graphql-modules';
import zod from 'zod';
import { PostgresDatabasePool, psql } from '@hive/postgres';

const IdentityModel = zod.object({
  id: zod.string(),
  addedAt: zod.number().transform(value => new Date(value)),
});

const ThirdPartyIdentityModel = zod.object({
  id: zod.string(),
  thirdPartyId: zod.enum(['github', 'google', 'okta', 'oidc']),
  thirdPartyUserId: zod.string(),
  email: zod.string(),
});

const EmailPasswordIdentityModel = zod.object({
  id: zod.string(),
  email: zod.string(),
});

const OIDCOrganizationModel = zod.object({
  oidcIntegrationId: zod.string(),
  organizationSlug: zod.string(),
});

const signInMethodTypes = {
  github: 'GITHUB',
  google: 'GOOGLE',
  okta: 'OKTA',
  oidc: 'OIDC',
} as const;

export type UserSignInMethod = {
  id: string;
  type: 'EMAIL_PASSWORD' | (typeof signInMethodTypes)[keyof typeof signInMethodTypes];
  email: string;
  oidcOrganizationSlug: string | null;
  addedAt: Date;
};

/**
 * An OIDC identity's third party user id is "<integration id>-<subject>".
 * Returns null for anything else, so it never reaches a uuid column.
 */
function oidcIntegrationIdOf(thirdPartyUserId: string): string | null {
  const id = thirdPartyUserId.slice(0, 36);
  return zod.uuid().safeParse(id).success ? id : null;
}

/** The sign-in identities connected to a user: the one it was created with and the linked ones. */
@Injectable({
  scope: Scope.Singleton,
  global: true,
})
export class UserSignInMethods {
  constructor(private pool: PostgresDatabasePool) {}

  async listForUser(userId: string): Promise<UserSignInMethod[]> {
    // The identity the user was created with is usually also in "users_linked_identities";
    // the earliest date wins below.
    const identityRows = await this.pool
      .any(
        psql`/* listUserSignInMethods: identities */
          SELECT "supertoken_user_id" AS "id", "created_at" AS "addedAt"
          FROM "users"
          WHERE "id" = ${userId} AND "supertoken_user_id" IS NOT NULL
          UNION ALL
          SELECT "identity_id"::text, "created_at"
          FROM "users_linked_identities"
          WHERE "user_id" = ${userId}
        `,
      )
      .then(zod.array(IdentityModel).parse);

    const addedAtById = new Map<string, Date>();
    for (const row of identityRows) {
      const current = addedAtById.get(row.id);
      if (!current || row.addedAt < current) {
        addedAtById.set(row.id, row.addedAt);
      }
    }

    const identityIds = [...addedAtById.keys()];
    if (identityIds.length === 0) {
      return [];
    }

    const [thirdPartyIdentities, emailPasswordIdentities] = await Promise.all([
      this.pool
        .any(
          psql`/* listUserSignInMethods: third party identities */
            SELECT
              "user_id" AS "id"
              , "third_party_id" AS "thirdPartyId"
              , "third_party_user_id" AS "thirdPartyUserId"
              , "email"
            FROM "supertokens_thirdparty_users"
            WHERE "app_id" = 'public' AND "user_id" = ANY(${psql.array(identityIds, 'bpchar')})
          `,
        )
        .then(zod.array(ThirdPartyIdentityModel).parse),
      this.pool
        .any(
          psql`/* listUserSignInMethods: email and password identities */
            SELECT "user_id" AS "id", "email"
            FROM "supertokens_emailpassword_users"
            WHERE "app_id" = 'public' AND "user_id" = ANY(${psql.array(identityIds, 'bpchar')})
          `,
        )
        .then(zod.array(EmailPasswordIdentityModel).parse),
    ]);

    const oidcIntegrationIds = [
      ...new Set(
        thirdPartyIdentities
          .filter(identity => identity.thirdPartyId === 'oidc')
          .map(identity => oidcIntegrationIdOf(identity.thirdPartyUserId))
          .filter((id): id is string => id !== null),
      ),
    ];
    const organizationSlugByOIDCIntegrationId = new Map(
      oidcIntegrationIds.length === 0
        ? []
        : await this.pool
            .any(
              psql`/* listUserSignInMethods: OIDC organizations */
                SELECT "oi"."id" AS "oidcIntegrationId", "o"."clean_id" AS "organizationSlug"
                FROM "oidc_integrations" "oi"
                INNER JOIN "organizations" "o" ON "o"."id" = "oi"."linked_organization_id"
                WHERE "oi"."id" = ANY(${psql.array(oidcIntegrationIds, 'uuid')})
              `,
            )
            .then(zod.array(OIDCOrganizationModel).parse)
            .then(rows => rows.map(row => [row.oidcIntegrationId, row.organizationSlug] as const)),
    );

    // Identities without a row in either table (e.g. deleted) are left out.
    const methods: UserSignInMethod[] = [
      ...emailPasswordIdentities.map(identity => ({
        id: identity.id,
        type: 'EMAIL_PASSWORD' as const,
        email: identity.email,
        oidcOrganizationSlug: null,
        addedAt: addedAtById.get(identity.id)!,
      })),
      ...thirdPartyIdentities.map(identity => {
        const oidcIntegrationId =
          identity.thirdPartyId === 'oidc' ? oidcIntegrationIdOf(identity.thirdPartyUserId) : null;
        return {
          id: identity.id,
          type: signInMethodTypes[identity.thirdPartyId],
          email: identity.email,
          oidcOrganizationSlug: oidcIntegrationId
            ? (organizationSlugByOIDCIntegrationId.get(oidcIntegrationId) ?? null)
            : null,
          addedAt: addedAtById.get(identity.id)!,
        };
      }),
    ];

    return methods.sort(
      (a, b) => a.addedAt.getTime() - b.addedAt.getTime() || a.id.localeCompare(b.id),
    );
  }
}
