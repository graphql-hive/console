// @vitest-environment jsdom
import { renderAtUrl } from '@/lib/testing/router';
import { createTestClient } from '@/lib/testing/urql';
import { screen } from '@testing-library/react';

// The tree imports every page; these stand in for what cannot load under jsdom.
// GitHub is enabled, so an account can be created without an email address and a password. SSO
// is enabled too, but alone it would not be enough to keep the sign-up page.
const emailPasswordRegistration = vi.hoisted(() => ({ current: true }));
vi.mock('@/env/frontend', async () => {
  const { env } = await import('@/lib/testing/mocks/env');
  return {
    get env() {
      return {
        ...env,
        auth: {
          ...env.auth,
          github: true,
          oidc: true,
          emailPasswordRegistration: emailPasswordRegistration.current,
        },
      };
    },
  };
});
vi.mock('@graphql-hive/laboratory', () => import('@/lib/testing/mocks/laboratory'));
vi.mock(
  '@/lib/laboratory-history-storage',
  () => import('@/lib/testing/mocks/laboratory-history-storage'),
);
vi.mock('@/components/schema-editor', async importOriginal => ({
  ...(await importOriginal<typeof import('@/components/schema-editor')>()),
  SchemaEditor: () => null,
}));
vi.mock('@/components/ui/primitives/chart/chart', () => ({ Chart: () => null }));

// Anonymous, as a visitor on the sign-up page is.
vi.mock('@/lib/auth/session', async () => {
  const standIn = await import('@/lib/testing/mocks/auth-session');
  const absent = { status: 'absent' } as const;
  return {
    ...standIn,
    getSnapshot: () => absent,
    getSession: () => null,
    doesSessionExist: async () => false,
  };
});
vi.mock('@/lib/auth/api', () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  lookupOidcId: vi.fn(),
}));

function emailField() {
  return document.querySelector('input[name="email"]');
}

describe('sign-up page with GitHub and SSO enabled', () => {
  beforeEach(() => {
    emailPasswordRegistration.current = true;
  });
  afterAll(() => {
    emailPasswordRegistration.current = true;
  });

  it('offers email and password next to GitHub and SSO', async () => {
    renderAtUrl('/auth/sign-up', { client: createTestClient() });
    await screen.findByText('Sign up with Github');
    expect(screen.getByText('Sign up with SSO')).toBeTruthy();
    expect(screen.getByText('Enter your information to create an account')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create an account' })).toBeTruthy();
    expect(emailField()).not.toBeNull();
  });

  it('only offers GitHub and SSO when email and password registration is disabled', async () => {
    emailPasswordRegistration.current = false;
    renderAtUrl('/auth/sign-up', { client: createTestClient() });
    await screen.findByText('Sign up with Github');
    expect(screen.getByText('Sign up with SSO')).toBeTruthy();
    expect(screen.getByText('Choose how you want to create an account')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Create an account' })).toBeNull();
    expect(emailField()).toBeNull();
  });

  it('keeps the sign-up link on the sign-in page when email and password registration is disabled', async () => {
    emailPasswordRegistration.current = false;
    renderAtUrl('/auth/sign-in', { client: createTestClient() });
    await screen.findByText('Login with Github');
    expect(screen.getByRole('link', { name: 'Sign up' })).toBeTruthy();
    // Existing users still sign in with their email address and password.
    expect(emailField()).not.toBeNull();
  });
});
