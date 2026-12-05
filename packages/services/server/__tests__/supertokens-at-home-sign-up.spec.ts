import fastify from 'fastify';
import { registerSupertokensAtHome } from '../src/supertokens-at-home';

const env = vi.hoisted(() => ({
  requestBroker: null,
  clientIPHeaderName: null,
  auth: { emailPasswordRegistration: true },
}));
vi.mock('../src/environment', () => ({ env }));

// Only the email lookup is reached when signing up with an email address that is already taken,
// so the other dependencies are empty stand-ins.
async function createServer() {
  const pool = {
    maybeOneFirst: vi.fn().mockResolvedValue('existing-user-id'),
    maybeOne: vi.fn().mockResolvedValue({
      userId: 'existing-user-id',
      email: 'admin@the-guild.dev',
      passwordHash: 'hash',
      timeJoined: 0,
    }),
  };
  const server = fastify();
  await registerSupertokensAtHome(
    server,
    { pool } as any,
    {} as any,
    {} as any,
    {} as any,
    { isFastifyRouteRateLimited: async () => false } as any,
    {} as any,
    () => {},
    { refreshTokenKey: 'refresh-token-key', accessTokenKey: 'key|public|private' },
    null,
    false,
    {} as any,
  );
  onTestFinished(() => server.close());
  return { server, pool };
}

function signUp(server: Awaited<ReturnType<typeof createServer>>['server']) {
  return server.inject({
    method: 'POST',
    url: '/auth-api/signup',
    payload: {
      formFields: [
        { id: 'firstName', value: 'Admin' },
        { id: 'lastName', value: 'User' },
        { id: 'email', value: 'admin@the-guild.dev' },
        { id: 'password', value: 'Password123!' },
      ],
    },
  });
}

afterEach(() => {
  env.auth.emailPasswordRegistration = true;
});

test('email and password sign up is rejected when registration is disabled', async () => {
  env.auth.emailPasswordRegistration = false;
  const { server, pool } = await createServer();

  const response = await signUp(server);

  expect(response.json()).toEqual({
    status: 'SIGN_UP_NOT_ALLOWED',
    reason: 'Signing up with email and password is disabled.',
  });
  // Rejected before looking up the email, so it does not reveal whether an account exists.
  expect(pool.maybeOneFirst).not.toHaveBeenCalled();
  expect(pool.maybeOne).not.toHaveBeenCalled();
});

test('email and password sign up is processed when registration is enabled', async () => {
  const { server, pool } = await createServer();

  const response = await signUp(server);

  expect(response.json()).toEqual({
    status: 'FIELD_ERROR',
    formFields: [{ id: 'email', error: 'This email already exists. Please sign in instead.' }],
  });
  expect(pool.maybeOneFirst).toHaveBeenCalledTimes(1);
});
