import { button, email, mjml, paragraph } from '../components.js';

export function renderAccountLinkConfirmationEmail(input: {
  /** Human readable sign-in method, e.g. "Email and password" or "Single sign-on (OIDC)". */
  methodLabel: string;
  /** Slug of the organization that configured the OIDC integration, if the method is OIDC. */
  oidcOrganizationSlug: string | null;
  confirmationLink: string;
  validForMinutes: number;
}) {
  return email({
    title: `Confirm the new sign-in method`,
    body: mjml`
      ${paragraph(mjml`Someone signed in to Hive Console with your email address using <strong>${input.methodLabel}</strong>, which is not connected to your account yet.`)}
      ${
        input.oidcOrganizationSlug
          ? paragraph(
              mjml`The identity provider was configured by the Hive Console organization <strong>${input.oidcOrganizationSlug}</strong>. Anyone can create an organization and configure an identity provider. Only continue if you trust this organization and you just signed in through it yourself.`,
            )
          : mjml``
      }
      ${paragraph(`If this was you, open the link below, sign in with a method you already use, and confirm. Once confirmed, the new sign-in method gives full access to your account.`)}
      ${button({ url: input.confirmationLink, text: 'Review sign-in method' })}
      ${paragraph(`This link is valid for ${input.validForMinutes} minutes.`)}
      ${paragraph(mjml`<strong>If this wasn't you, ignore this email.</strong> Nothing changes unless you confirm.`)}
    `,
  });
}
