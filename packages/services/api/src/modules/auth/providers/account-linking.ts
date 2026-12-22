import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Inject, Injectable } from 'graphql-modules';
import zod from 'zod';
import { PostgresDatabasePool, psql } from '@hive/postgres';
import { TaskScheduler } from '@hive/workflows/kit';
import {
  ACCOUNT_LINK_CONFIRMATION_VALID_MINUTES,
  AccountLinkConfirmationTask,
} from '@hive/workflows/tasks/account-link-confirmation';
import type { User } from '../../../shared/entities';
import { Logger } from '../../shared/providers/logger';
import { Storage } from '../../shared/providers/storage';
import { WEB_APP_URL } from '../../shared/providers/tokens';
import { UserSignInMethods, type UserSignInMethod } from './user-sign-in-methods';

/** A pending request is not sent again within this window, so signing in repeatedly can not spam. */
const RESEND_COOLDOWN_MINUTES = 5;

export const AccountLinkMethodModel = zod.enum([
  'emailpassword',
  'github',
  'google',
  'okta',
  'oidc',
]);
export type AccountLinkMethod = zod.output<typeof AccountLinkMethodModel>;

const methodLabels: Record<AccountLinkMethod, string> = {
  emailpassword: 'Email and password',
  github: 'GitHub',
  google: 'Google',
  okta: 'Okta',
  oidc: 'Single sign-on (OIDC)',
};

const methodBySignInMethodType: Record<UserSignInMethod['type'], AccountLinkMethod> = {
  EMAIL_PASSWORD: 'emailpassword',
  GITHUB: 'github',
  GOOGLE: 'google',
  OKTA: 'okta',
  OIDC: 'oidc',
};

const LinkRequestModel = zod.object({
  id: zod.uuid(),
  userId: zod.uuid(),
  identityId: zod.string(),
  email: zod.string(),
  method: AccountLinkMethodModel,
  oidcIntegrationId: zod.uuid().nullable(),
  oidcOrganizationSlug: zod.string().nullable(),
  tokenHash: zod.string(),
  createdAt: zod.number().transform(v => new Date(v)),
  expiresAt: zod.number().transform(v => new Date(v)),
});

type LinkRequest = zod.output<typeof LinkRequestModel>;

/**
 * What the browser that started the sign-in may know about its request: whether it is still
 * waiting, or confirmed so signing in again succeeds. Declined, expired and unknown requests look
 * the same.
 */
export type AccountLinkStatus = 'PENDING' | 'CONFIRMED' | 'NOT_PENDING';

const InvalidLinkMessage = 'The confirmation link is invalid or has expired.';

/**
 * The token is valid, so whoever opened the link received the email sent to `email`; naming the
 * address tells them which account to sign in with and reveals nothing they did not already have.
 */
function wrongAccountMessage(email: string) {
  return `This confirmation link is for a different account. Sign in with the account for ${email} to confirm it.`;
}

/**
 * Linking a sign-in identity to an existing user with the same email address, if the email address
 * of the identity is not proven at sign-in.
 *
 * Whoever controls an identity can claim any email address with it (a self-configured OIDC provider,
 * an email/password sign up, ...). So such an identity is never linked automatically. Instead, the
 * owner of the existing user receives an email and has to confirm the link while signed in with a
 * method they already use.
 */
@Injectable({
  global: true,
})
export class AccountLinking {
  private logger: Logger;

  constructor(
    logger: Logger,
    private pool: PostgresDatabasePool,
    private storage: Storage,
    private taskScheduler: TaskScheduler,
    private userSignInMethods: UserSignInMethods,
    @Inject(WEB_APP_URL) private appBaseUrl: string,
  ) {
    this.logger = logger.child({ source: 'AccountLinking' });
  }

  /**
   * Store a pending link request for the identity and email the owner of the user.
   * A pending request is reused, and its email is not sent again within the cooldown.
   * Returns the id of the request, which only allows reading its status (see `getStatus`).
   */
  async requestLink(input: {
    user: User;
    identityId: string;
    email: string;
    method: AccountLinkMethod;
    oidcIntegrationId: string | null;
    enabledMethods: readonly AccountLinkMethod[];
  }): Promise<{ requestId: string }> {
    const token = randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(token, await bcrypt.genSalt());

    // Only replaces the token if the existing request is expired or outside the resend cooldown.
    // Otherwise no row is returned and no email is sent.
    const request = await this.pool
      .maybeOne(
        psql`/* requestLink */
          INSERT INTO "user_identity_link_requests" AS "r" (
            "user_id"
            , "identity_id"
            , "email"
            , "method"
            , "oidc_integration_id"
            , "token_hash"
            , "expires_at"
          )
          VALUES (
            ${input.user.id}
            , ${input.identityId}
            , lower(${input.email})
            , ${input.method}
            , ${input.oidcIntegrationId}
            , ${tokenHash}
            , now() + make_interval(mins => ${ACCOUNT_LINK_CONFIRMATION_VALID_MINUTES})
          )
          ON CONFLICT ("user_id", "identity_id") DO UPDATE SET
            "email" = EXCLUDED."email"
            , "method" = EXCLUDED."method"
            , "oidc_integration_id" = EXCLUDED."oidc_integration_id"
            , "token_hash" = EXCLUDED."token_hash"
            , "expires_at" = EXCLUDED."expires_at"
            , "last_sent_at" = now()
            , "confirmed_at" = NULL
          WHERE
            "r"."expires_at" <= now()
            OR "r"."confirmed_at" IS NOT NULL
            OR "r"."last_sent_at" <= now() - make_interval(mins => ${RESEND_COOLDOWN_MINUTES})
          RETURNING "r"."id"
        `,
      )
      .then(zod.object({ id: zod.uuid() }).nullable().parse);

    if (!request) {
      this.logger.debug(
        'pending link request was sent recently, skip sending again. (userId=%s, identityId=%s)',
        input.user.id,
        input.identityId,
      );
      const requestId = await this.pool
        .oneFirst(
          psql`/* requestLink: pending request */
            SELECT "id" FROM "user_identity_link_requests"
            WHERE "user_id" = ${input.user.id} AND "identity_id" = ${input.identityId}
          `,
        )
        .then(zod.uuid().parse);
      return { requestId };
    }

    const oidcOrganizationSlug = input.oidcIntegrationId
      ? await this.pool
          .maybeOneFirst(
            psql`/* requestLink: oidc organization slug */
              SELECT "o"."clean_id"
              FROM "oidc_integrations" "oi"
              INNER JOIN "organizations" "o" ON "o"."id" = "oi"."linked_organization_id"
              WHERE "oi"."id" = ${input.oidcIntegrationId}
            `,
          )
          .then(zod.string().nullable().parse)
      : null;

    const link = new URL('/auth/confirm-account-link', this.appBaseUrl);
    link.searchParams.set('requestId', request.id);
    link.searchParams.set('token', token);

    await this.taskScheduler.scheduleTask(AccountLinkConfirmationTask, {
      user: {
        email: input.user.email,
      },
      methodLabel: methodLabels[input.method],
      oidcOrganizationSlug,
      existingMethods: await this.listUsableMethods(input.user, input.enabledMethods),
      confirmationLink: link.toString(),
    });

    this.logger.debug(
      'link request email scheduled. (userId=%s, identityId=%s, method=%s)',
      input.user.id,
      input.identityId,
      input.method,
    );

    return { requestId: request.id };
  }

  /**
   * The methods the owner can sign in with to confirm a request. Only for the email to the owner:
   * the browser that started the sign-in must not learn them.
   */
  private async listUsableMethods(user: User, enabledMethods: readonly AccountLinkMethod[]) {
    const signInMethods = await this.userSignInMethods.listForUser(user.id);

    return signInMethods.flatMap(signInMethod => {
      const method = methodBySignInMethodType[signInMethod.type];
      const isIntegrationDeleted = method === 'oidc' && !signInMethod.oidcOrganizationSlug;
      if (!enabledMethods.includes(method) || isIntegrationDeleted) {
        return [];
      }
      return {
        label: methodLabels[method],
        oidcOrganizationSlug: signInMethod.oidcOrganizationSlug,
        email:
          signInMethod.email.toLowerCase() === user.email.toLowerCase() ? null : signInMethod.email,
      };
    });
  }

  /** Status of a request, polled by the browser that started the sign-in. */
  async getStatus(input: { requestId: string }): Promise<AccountLinkStatus> {
    if (!zod.uuid().safeParse(input.requestId).success) {
      return 'NOT_PENDING';
    }

    const request = await this.pool
      .maybeOne(
        psql`/* getAccountLinkStatus */
          SELECT
            "confirmed_at" IS NOT NULL AS "confirmed"
            , "expires_at" > now() AS "valid"
          FROM "user_identity_link_requests"
          WHERE "id" = ${input.requestId}
        `,
      )
      .then(zod.object({ confirmed: zod.boolean(), valid: zod.boolean() }).nullable().parse);

    if (request?.confirmed) {
      return 'CONFIRMED';
    }

    return request?.valid ? 'PENDING' : 'NOT_PENDING';
  }

  /**
   * Details of a pending request, for the confirmation page.
   * Only available to the owner of the user the identity would be linked to.
   */
  async getRequest(input: { viewer: User; requestId: string; token: string }) {
    const request = await this.findValidRequest(input);

    if (!request) {
      return { ok: false as const, message: InvalidLinkMessage };
    }

    if (request.userId !== input.viewer.id) {
      return { ok: false as const, message: wrongAccountMessage(request.email) };
    }

    return {
      ok: true as const,
      request: {
        id: request.id,
        email: request.email,
        method: request.method,
        methodLabel: methodLabels[request.method],
        oidcOrganizationSlug: request.oidcOrganizationSlug,
        createdAt: request.createdAt,
      },
    };
  }

  /** Link the identity to the viewer. The viewer must own the user the request was created for. */
  async confirm(input: { viewer: User; requestId: string; token: string }) {
    const request = await this.findValidRequest(input);

    if (!request) {
      return { ok: false as const, message: InvalidLinkMessage };
    }

    if (request.userId !== input.viewer.id) {
      return { ok: false as const, message: wrongAccountMessage(request.email) };
    }

    const result = await this.storage.linkUserIdentity({
      userId: request.userId,
      superTokensUserId: request.identityId,
      email: request.email,
      oidcIntegration: request.oidcIntegrationId ? { id: request.oidcIntegrationId } : null,
    });

    if (!result.ok) {
      this.logger.debug('linking the identity failed. (reason=%s)', result.reason);
      return { ok: false as const, message: result.reason };
    }

    await this.pool.transaction('confirmAccountLink', async t => {
      // The owner of the email address confirmed the identity, so its email address is proven.
      await t.query(psql`/* confirmAccountLink: verify email */
        INSERT INTO "email_verifications" ("user_identity_id", "email", "verified_at")
        VALUES (${request.identityId}, lower(${request.email}), now())
        ON CONFLICT ("user_identity_id", "email") DO UPDATE SET
          "verified_at" = now()
          , "token_hash" = NULL
          , "expires_at" = NULL
      `);

      // Kept, so the browser that started the sign-in learns it can sign in again (`getStatus`).
      await t.query(psql`/* confirmAccountLink: mark request confirmed */
        UPDATE "user_identity_link_requests" SET "confirmed_at" = now() WHERE "id" = ${request.id}
      `);
    });

    this.logger.info(
      'identity linked after confirmation. (userId=%s, identityId=%s, method=%s)',
      request.userId,
      request.identityId,
      request.method,
    );

    return { ok: true as const, user: result.user };
  }

  /**
   * Discard a request ("This wasn't me"). The token is enough, so it works without signing in.
   */
  async reject(input: { requestId: string; token: string }) {
    const request = await this.findValidRequest(input);

    if (!request) {
      return { ok: false as const, message: InvalidLinkMessage };
    }

    await this.pool.query(psql`/* rejectAccountLink */
      DELETE FROM "user_identity_link_requests" WHERE "id" = ${request.id}
    `);

    this.logger.info(
      'link request rejected. (userId=%s, identityId=%s, method=%s)',
      request.userId,
      request.identityId,
      request.method,
    );

    return { ok: true as const };
  }

  private async findValidRequest(input: {
    requestId: string;
    token: string;
  }): Promise<LinkRequest | null> {
    if (!zod.uuid().safeParse(input.requestId).success) {
      return null;
    }

    const request = await this.pool
      .maybeOne(
        psql`/* findValidRequest */
          SELECT
            "r"."id"
            , "r"."user_id" AS "userId"
            , "r"."identity_id" AS "identityId"
            , "r"."email"
            , "r"."method"
            , "r"."oidc_integration_id" AS "oidcIntegrationId"
            , "o"."clean_id" AS "oidcOrganizationSlug"
            , "r"."token_hash" AS "tokenHash"
            , "r"."created_at" AS "createdAt"
            , "r"."expires_at" AS "expiresAt"
          FROM "user_identity_link_requests" "r"
          LEFT JOIN "oidc_integrations" "oi" ON "oi"."id" = "r"."oidc_integration_id"
          LEFT JOIN "organizations" "o" ON "o"."id" = "oi"."linked_organization_id"
          WHERE "r"."id" = ${input.requestId} AND "r"."confirmed_at" IS NULL
        `,
      )
      .then(LinkRequestModel.nullable().parse);

    if (!request || request.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    if (!(await bcrypt.compare(input.token, request.tokenHash))) {
      return null;
    }

    return request;
  }
}
