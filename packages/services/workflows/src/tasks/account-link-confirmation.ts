import { z } from 'zod';
import { defineTask, implementTask } from '../kit.js';
import { attemptEmail, EMAIL_MAX_ATTEMPTS } from '../lib/emails/retry-policy.js';
import { renderAccountLinkConfirmationEmail } from '../lib/emails/templates/account-link-confirmation.js';

/** How long an account link confirmation link stays valid; the email states it and the API enforces it. */
export const ACCOUNT_LINK_CONFIRMATION_VALID_MINUTES = 30;

export const AccountLinkConfirmationTask = defineTask({
  name: 'accountLinkConfirmation',
  maxAttempts: EMAIL_MAX_ATTEMPTS,
  schema: z.object({
    user: z.object({
      email: z.string(),
    }),
    methodLabel: z.string(),
    oidcOrganizationSlug: z.string().nullable(),
    existingMethods: z.array(
      z.object({
        label: z.string(),
        oidcOrganizationSlug: z.string().nullable(),
        email: z.string().nullable(),
      }),
    ),
    confirmationLink: z.string(),
  }),
});

export const task = implementTask(AccountLinkConfirmationTask, async args => {
  const body = await renderAccountLinkConfirmationEmail({
    methodLabel: args.input.methodLabel,
    oidcOrganizationSlug: args.input.oidcOrganizationSlug,
    existingMethods: args.input.existingMethods,
    confirmationLink: args.input.confirmationLink,
    validForMinutes: ACCOUNT_LINK_CONFIRMATION_VALID_MINUTES,
  });

  await attemptEmail(
    () =>
      args.context.email.send({
        to: args.input.user.email,
        subject: 'Confirm the new sign-in method for your Hive Console account',
        body,
      }),
    args,
  );
});
