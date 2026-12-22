import { button, email, mjml, paragraph } from '../components.js';

export type ExistingSignInMethod = {
  /** Human readable sign-in method, e.g. "GitHub". */
  label: string;
  /** Slug of the organization to sign in through, if the method is OIDC. */
  oidcOrganizationSlug: string | null;
  /** Email address of the sign-in method, if it differs from the one of the account. */
  email: string | null;
};

function existingMethodsList(methods: ExistingSignInMethod[]) {
  let items = mjml``;
  for (const method of methods) {
    const organization = method.oidcOrganizationSlug
      ? mjml` via <strong>${method.oidcOrganizationSlug}</strong>`
      : mjml``;
    const address = method.email ? mjml` (${method.email})` : mjml``;
    items = mjml`${items}<li>${method.label}${organization}${address}</li>`;
  }
  return mjml`<ul>${items}</ul>`;
}

export function renderAccountLinkConfirmationEmail(input: {
  /** Human readable sign-in method, e.g. "Email and password" or "Single sign-on (OIDC)". */
  methodLabel: string;
  /** Slug of the organization that configured the OIDC integration, if the method is OIDC. */
  oidcOrganizationSlug: string | null;
  /** Methods the owner can sign in with to confirm. */
  existingMethods: ExistingSignInMethod[];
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
      ${
        input.existingMethods.length > 0
          ? paragraph(
              mjml`If this was you, open the link below, sign in with one of the methods already connected to your account, and confirm:${existingMethodsList(input.existingMethods)}`,
            )
          : paragraph(
              `If this was you, open the link below, sign in with a method you already use, and confirm.`,
            )
      }
      ${paragraph(`Once confirmed, the new sign-in method gives full access to your account.`)}
      ${button({ url: input.confirmationLink, text: 'Review sign-in method' })}
      ${paragraph(`This link is valid for ${input.validForMinutes} minutes.`)}
      ${paragraph(mjml`<strong>If this wasn't you, ignore this email.</strong> Nothing changes unless you confirm.`)}
    `,
  });
}
