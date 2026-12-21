import { env } from '@/env/frontend';

type Provider = 'google' | 'okta' | 'github' | 'oidc';
const providers: Provider[] = ['google', 'okta', 'github', 'oidc'];

export const enabledProviders: Provider[] = providers.filter(provider => !!env.auth[provider]);

export function isProviderEnabled(provider: Provider) {
  return enabledProviders.includes(provider);
}

/**
 * Whether the sign-up page offers a way to create an account, either with an email address and a
 * password or through Google, GitHub or Okta. OIDC does not count: SSO users are created when they
 * first sign in through their organization, which the sign-in page already offers.
 */
export function isSignUpAvailable() {
  return (
    env.auth.emailPasswordRegistration || enabledProviders.some(provider => provider !== 'oidc')
  );
}
