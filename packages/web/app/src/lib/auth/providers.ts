import { env } from '@/env/frontend';

type Provider = 'google' | 'okta' | 'github' | 'oidc';
const providers: Provider[] = ['google', 'okta', 'github', 'oidc'];

export const enabledProviders: Provider[] = providers.filter(provider => !!env.auth[provider]);

export function isProviderEnabled(provider: Provider) {
  return enabledProviders.includes(provider);
}

/**
 * Whether a visitor can create an account, either with an email address and a password or through
 * one of the enabled providers.
 */
export function isSignUpAvailable() {
  return env.auth.emailPasswordRegistration || enabledProviders.length > 0;
}
