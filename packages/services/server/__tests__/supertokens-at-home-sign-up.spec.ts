import fastify from 'fastify';
import { registerSupertokensAtHome } from '../src/supertokens-at-home';

vi.mock('../src/environment', () => ({
  env: {
    requestBroker: null,
    auth: { emailPasswordRegistration: false },
  },
}));

test('email and password sign up is rejected when registration is disabled', async () => {
  // The sign up is rejected before anything is looked up, so the dependencies are empty stand-ins.
  const pool = { maybeOneFirst: vi.fn(), maybeOne: vi.fn() };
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

  const response = await server.inject({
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

  expect(response.json()).toEqual({
    status: 'SIGN_UP_NOT_ALLOWED',
    reason: 'Signing up with email and password is disabled.',
  });
  // Rejected before looking up the email, so it does not reveal whether an account exists.
  expect(pool.maybeOneFirst).not.toHaveBeenCalled();
  expect(pool.maybeOne).not.toHaveBeenCalled();
});
