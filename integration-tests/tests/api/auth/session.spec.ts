import { password } from 'testkit/auth';
import { graphql } from 'testkit/gql';
import { execute } from 'testkit/graphql';
import { initSeed } from 'testkit/seed';
import { generateUnique, getServiceHost } from 'testkit/utils';
import {
  AccessTokenKeyContainer,
  createAccessToken,
  createRefreshToken,
  parseAccessToken,
  sha256,
} from '@hive/api/modules/auth/lib/supertokens-at-home/crypto';
import { psql } from '@hive/postgres';
import { ensureEnv } from '../../../testkit/env';

const baseUrl = await getServiceHost('server', 3001).then(r => `http://${r}`);

const Session_MeQuery = graphql(`
  query Session_MeQuery {
    me {
      id
    }
  }
`);

type Tokens = { accessToken: string; refreshToken: string };

function readTokens(response: Response): Tokens {
  const cookies = new Map(
    response.headers.getSetCookie().map(cookie => {
      const [name, value] = cookie.split(';')[0].split('=');
      return [name, decodeURIComponent(value)] as const;
    }),
  );
  return {
    accessToken: cookies.get('sAccessToken') ?? '',
    refreshToken: cookies.get('sRefreshToken') ?? '',
  };
}

async function signIn(email: string): Promise<Tokens> {
  const response = await fetch(`${baseUrl}/auth-api/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      formFields: [
        { id: 'email', value: email },
        { id: 'password', value: password },
      ],
    }),
  });
  await expect(response.json()).resolves.toMatchObject({ status: 'OK' });
  return readTokens(response);
}

async function refresh(refreshToken: string) {
  const response = await fetch(`${baseUrl}/auth-api/session/refresh`, {
    method: 'POST',
    headers: { cookie: `sRefreshToken=${encodeURIComponent(refreshToken)}` },
  });
  return { status: response.status, ...readTokens(response) };
}

function signOut(cookie?: string) {
  return fetch(`${baseUrl}/auth-api/signout`, {
    method: 'POST',
    headers: cookie ? { cookie } : {},
  });
}

async function isAuthenticated(accessToken: string) {
  const { rawBody } = await execute({ document: Session_MeQuery, authToken: accessToken });
  return !!rawBody.data?.me.id;
}

test.concurrent('signing out ends the session, but no other session', async ({ expect }) => {
  const { ownerEmail } = await initSeed().createOwner();
  const session = await signIn(ownerEmail);
  const otherSession = await signIn(ownerEmail);
  await expect(isAuthenticated(session.accessToken)).resolves.toBe(true);

  const response = await signOut(`sAccessToken=${session.accessToken}`);
  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual({ status: 'OK' });
  expect(readTokens(response)).toEqual({ accessToken: '', refreshToken: '' });

  await expect(isAuthenticated(session.accessToken)).resolves.toBe(false);
  await expect(refresh(session.refreshToken)).resolves.toMatchObject({ status: 404 });
  await expect(isAuthenticated(otherSession.accessToken)).resolves.toBe(true);
});

test.concurrent('signing out with an expired access token ends the session', async ({ expect }) => {
  const { ownerEmail } = await initSeed().createOwner();
  const session = await signIn(ownerEmail);
  const accessTokenKey = new AccessTokenKeyContainer(ensureEnv('SUPERTOKENS_ACCESS_TOKEN_KEY'));
  const claims = parseAccessToken(session.accessToken, accessTokenKey.publicKey);
  const { token: expiredAccessToken } = createAccessToken(
    {
      sub: claims.sub,
      sessionHandle: claims.sessionHandle,
      refreshTokenHash1: claims.refreshTokenHash1,
      parentRefreshTokenHash1: claims.parentRefreshTokenHash1 ?? null,
      sessionData: { exp: Math.floor(Date.now() / 1000) - 60 },
    },
    accessTokenKey,
  );
  await expect(isAuthenticated(expiredAccessToken)).resolves.toBe(false);

  await signOut(`sAccessToken=${expiredAccessToken}`);

  await expect(refresh(session.refreshToken)).resolves.toMatchObject({ status: 404 });
});

test.concurrent('signing out without a valid access token succeeds', async ({ expect }) => {
  for (const cookie of [undefined, 'sAccessToken=invalid']) {
    const response = await signOut(cookie);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: 'OK' });
  }
});

test.concurrent('a session can be refreshed repeatedly', async ({ expect }) => {
  const { ownerEmail } = await initSeed().createOwner();
  let session = await signIn(ownerEmail);

  for (let i = 0; i < 3; i++) {
    const refreshed = await refresh(session.refreshToken);
    expect(refreshed.status).toBe(200);
    await expect(isAuthenticated(refreshed.accessToken)).resolves.toBe(true);
    session = refreshed;
  }
});

test.concurrent('reusing the sign-in refresh token ends the session', async ({ expect }) => {
  const { ownerEmail } = await initSeed().createOwner();
  const session = await signIn(ownerEmail);
  const refreshed = await refresh(session.refreshToken);
  expect(refreshed.status).toBe(200);

  await expect(refresh(session.refreshToken)).resolves.toMatchObject({ status: 404 });

  await expect(isAuthenticated(refreshed.accessToken)).resolves.toBe(false);
  await expect(refresh(refreshed.refreshToken)).resolves.toMatchObject({ status: 404 });
});

test.concurrent(
  'a session created before sign-in refresh tokens had a parent can be refreshed',
  async ({ expect }) => {
    const seed = initSeed();
    const { ownerEmail } = await seed.createOwner();
    const { accessToken } = await signIn(ownerEmail);
    const { publicKey } = new AccessTokenKeyContainer(ensureEnv('SUPERTOKENS_ACCESS_TOKEN_KEY'));
    const { sessionHandle, sub } = parseAccessToken(accessToken, publicKey);
    const legacyRefreshToken = createRefreshToken(
      { sessionHandle, userId: sub, parentRefreshTokenHash1: null },
      ensureEnv('SUPERTOKENS_REFRESH_TOKEN_KEY'),
    );
    await using connection = await seed.createDbConnection();
    await connection.pool.query(psql`
      UPDATE "supertokens_session_info"
      SET "refresh_token_hash_2" = ${sha256(sha256(legacyRefreshToken))}
      WHERE "session_handle" = ${sessionHandle}
    `);

    const refreshed = await refresh(legacyRefreshToken);
    expect(refreshed.status).toBe(200);
    await expect(refresh(refreshed.refreshToken)).resolves.toMatchObject({ status: 200 });
  },
);

test.concurrent('refreshing replaces the sign-in access token', async ({ expect }) => {
  const { ownerEmail } = await initSeed().createOwner();
  const session = await signIn(ownerEmail);
  await expect(isAuthenticated(session.accessToken)).resolves.toBe(true);

  const refreshed = await refresh(session.refreshToken);

  await expect(isAuthenticated(session.accessToken)).resolves.toBe(false);
  await expect(isAuthenticated(refreshed.accessToken)).resolves.toBe(true);
});

test.concurrent('resetting the password ends all sessions of the user', async ({ expect }) => {
  const seed = initSeed();
  const { ownerEmail } = await seed.createOwner();
  const sessions = [await signIn(ownerEmail), await signIn(ownerEmail)];
  const { publicKey } = new AccessTokenKeyContainer(ensureEnv('SUPERTOKENS_ACCESS_TOKEN_KEY'));
  const { sub: userId } = parseAccessToken(sessions[0].accessToken, publicKey);

  // Written directly, so the test does not have to wait for the email.
  const resetToken = generateUnique();
  await using connection = await seed.createDbConnection();
  await connection.pool.query(psql`
    INSERT INTO "supertokens_emailpassword_pswd_reset_tokens" (
      "app_id", "user_id", "token", "email", "token_expiry"
    ) VALUES (
      'public', ${userId}, ${sha256(resetToken)}, ${ownerEmail}, ${Date.now() + 60_000}
    )
  `);

  const resetPassword = async (token: string) => {
    const response = await fetch(`${baseUrl}/auth-api/user/password/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: 'token',
        token,
        formFields: [{ id: 'password', value: 'Ilikebigturtles!47' }],
      }),
    });
    return response.json();
  };

  await expect(resetPassword('unknown')).resolves.toEqual({
    status: 'RESET_PASSWORD_INVALID_TOKEN_ERROR',
  });
  await expect(isAuthenticated(sessions[0].accessToken)).resolves.toBe(true);

  await expect(resetPassword(resetToken)).resolves.toEqual({ status: 'OK' });
  for (const session of sessions) {
    await expect(isAuthenticated(session.accessToken)).resolves.toBe(false);
    await expect(refresh(session.refreshToken)).resolves.toMatchObject({ status: 404 });
  }
});
