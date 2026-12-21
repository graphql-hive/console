type AuthSettings = Partial<typeof import('@/env/frontend').env.auth>;

// The enabled providers are read from the env once, at import; each case loads the module with its
// own auth settings.
const auth = vi.hoisted(() => ({ current: {} as AuthSettings }));
vi.mock('@/env/frontend', async () => {
  const { env } = await import('@/lib/testing/mocks/env');
  return {
    get env() {
      return { ...env, auth: { ...env.auth, ...auth.current } };
    },
  };
});

async function isSignUpAvailableWith(settings: AuthSettings) {
  auth.current = settings;
  vi.resetModules();
  const { isSignUpAvailable } = await import('./providers');
  return isSignUpAvailable();
}

describe('isSignUpAvailable', () => {
  afterAll(() => {
    auth.current = {};
  });

  it('is available while email and password registration is enabled', async () => {
    expect(await isSignUpAvailableWith({ emailPasswordRegistration: true })).toBe(true);
  });

  describe('with email and password registration disabled', () => {
    const disabled = { emailPasswordRegistration: false };

    it.each([
      ['GitHub', { github: true }],
      ['Google', { google: true }],
      ['Okta', { okta: { hidden: false } }],
    ])('is available through %s', async (_, providers) => {
      expect(await isSignUpAvailableWith({ ...disabled, ...providers })).toBe(true);
    });

    // SSO users get their account when they first sign in, which needs no sign-up page.
    it.each([
      ['no provider', {}],
      ['only OIDC', { oidc: true }],
    ])('is unavailable with %s', async (_, providers) => {
      expect(await isSignUpAvailableWith({ ...disabled, ...providers })).toBe(false);
    });
  });
});
