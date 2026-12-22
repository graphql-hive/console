import { type MigrationExecutor } from '../pg-migrator';

/**
 * Pending requests for linking a sign-in identity to an existing user with the same email address.
 *
 * An identity whose email address is not proven at sign-in (e.g. email/password sign up or an
 * OIDC integration without a verified domain for that email) is not linked automatically.
 * Instead, a request is stored here and the owner of the existing user has to confirm it while
 * signed in. Only confirmed links are written to "users_linked_identities".
 *
 * A confirmed request is kept with "confirmed_at" set, so the browser that started the sign-in
 * can learn that it may sign in again; it can not be confirmed a second time.
 */
export default {
  name: '2026.12.21T00-00-00.user-identity-link-requests.ts',
  run: ({ psql }) => psql`
    CREATE TABLE IF NOT EXISTS "user_identity_link_requests" (
      "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4()
      , "user_id" uuid NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE
      , "identity_id" uuid NOT NULL
      , "email" text NOT NULL
      , "method" text NOT NULL
      , "oidc_integration_id" uuid REFERENCES "oidc_integrations" ("id") ON DELETE CASCADE
      , "token_hash" text NOT NULL
      , "created_at" timestamptz NOT NULL DEFAULT now()
      , "last_sent_at" timestamptz NOT NULL DEFAULT now()
      , "expires_at" timestamptz NOT NULL
      , "confirmed_at" timestamptz
      , UNIQUE ("user_id", "identity_id")
    );

    CREATE INDEX IF NOT EXISTS "user_identity_link_requests_identity_id_idx"
      ON "user_identity_link_requests" ("identity_id");

    -- For "ON DELETE CASCADE"; "user_id" is already covered by the unique constraint.
    CREATE INDEX IF NOT EXISTS "user_identity_link_requests_oidc_integration_id_idx"
      ON "user_identity_link_requests" ("oidc_integration_id");
  `,
} satisfies MigrationExecutor;
