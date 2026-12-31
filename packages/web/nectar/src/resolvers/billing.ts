import { GraphQLError } from 'graphql';
import type { Resolvers } from '../__generated__/types';
import { allowed, can } from '../answer/can';
import { billingOf, invoicesOf, proPrice, setBilling, upcomingInvoiceOf } from '../world/billing';
import { includedOperations, retentionDays } from '../world/traffic';
import type { OrganizationNode, World } from '../world/world';

const none = {
  hasPaymentIssues: false,
  paymentMethod: null,
  billingAddress: null,
  invoices: null,
  upcomingInvoice: null,
};

function organizationFor(world: World, slug: string): OrganizationNode {
  const organization = world.organization({ slug });
  if (!organization) {
    throw new Error('Organization not found');
  }
  return organization;
}

export const billingResolvers: Resolvers = {
  Query: {
    billingPlans: () => [
      {
        id: 'HOBBY',
        planType: 'HOBBY',
        basePrice: 0,
        name: 'Hobby',
        description: 'Free for non-commercial use, startups, side-projects and just experiments.',
        includedOperationsLimit: includedOperations.HOBBY,
        rateLimit: 'MONTHLY_LIMITED',
        pricePerOperationsUnit: 0,
        retentionInDays: retentionDays.HOBBY,
      },
      {
        id: 'PRO',
        planType: 'PRO',
        basePrice: proPrice.base,
        name: 'Pro',
        description:
          'For production-ready applications that requires long retention, high ingestion capacity.',
        includedOperationsLimit: includedOperations.PRO,
        pricePerOperationsUnit: proPrice.perMillion,
        retentionInDays: retentionDays.PRO,
        rateLimit: 'MONTHLY_QUOTA',
      },
      {
        id: 'ENTERPRISE',
        planType: 'ENTERPRISE',
        basePrice: null,
        name: 'Enterprise',
        description:
          'For enterprise and organization that requires custom setup and custom data ingestion rates.',
        includedOperationsLimit: includedOperations.ENTERPRISE,
        pricePerOperationsUnit: null,
        retentionInDays: retentionDays.ENTERPRISE,
        rateLimit: 'UNLIMITED',
      },
    ],
  },
  Organization: {
    billingConfiguration: (organization, _args, { world, now }) => {
      if (organization.data.plan === 'ENTERPRISE') {
        return { ...none, hasActiveSubscription: true, canUpdateSubscription: false };
      }
      const billing = billingOf(organization);
      if (!billing) {
        return { ...none, hasActiveSubscription: false, canUpdateSubscription: true };
      }
      if (organization.data.plan === 'PRO' && billing.wire) {
        return { ...none, hasActiveSubscription: true, canUpdateSubscription: false };
      }
      const card = billing.card;
      const address = billing.address;
      return {
        hasActiveSubscription: true,
        canUpdateSubscription: can(world, organization, 'billing:update'),
        hasPaymentIssues: billing.failing === true,
        paymentMethod: card
          ? {
              brand: card.brand,
              last4: card.last4,
              expMonth: card.expMonth,
              expYear: now.getUTCFullYear() + card.expiresInYears,
            }
          : null,
        billingAddress: address
          ? {
              line1: address.line1,
              line2: address.line2 ?? null,
              city: address.city,
              state: address.state ?? null,
              postalCode: address.postalCode,
              country: address.country,
            }
          : null,
        invoices: invoicesOf(organization, now),
        upcomingInvoice: upcomingInvoiceOf(organization, now),
      };
    },
  },
  Mutation: {
    // Nectar has no payment provider to send anyone to.
    generateStripePortalLink: () => 'https://example.com/billing-portal',
    upgradeToPro: (_, { input }, { world }) => {
      const organization = organizationFor(world, input.organization.organizationSlug);
      allowed(world, organization, 'billing:update');
      if (organization.data.plan !== 'HOBBY') {
        throw new GraphQLError('Unable to upgrade to Pro from your current plan');
      }
      world.setPlan(organization, 'PRO', input.monthlyLimits.operations || includedOperations.PRO);
      // No card is taken: a stand-in is on file, and nothing has been invoiced yet.
      setBilling(organization, {
        card: { brand: 'visa', last4: '4242', expMonth: 12, expiresInYears: 2 },
      });
      return { previousPlan: 'HOBBY', newPlan: 'PRO', organization };
    },
    downgradeToHobby: (_, { input }, { world }) => {
      const organization = organizationFor(world, input.organization.organizationSlug);
      allowed(world, organization, 'billing:update');
      if (organization.data.plan !== 'PRO') {
        throw new GraphQLError('Unable to downgrade from Pro from your current plan');
      }
      world.setPlan(organization, 'HOBBY', includedOperations.HOBBY);
      setBilling(organization, null);
      return { previousPlan: 'PRO', newPlan: 'HOBBY', organization };
    },
    updateOrgRateLimit: (_, { selector, monthlyLimits }, { world }) => {
      const organization = organizationFor(world, selector.organizationSlug);
      if (organization.data.plan !== 'PRO') {
        throw new GraphQLError('Only PRO organizations can update rate limits via API');
      }
      allowed(world, organization, 'billing:update');
      world.setPlan(organization, 'PRO', monthlyLimits.operations);
      return organization;
    },
  },
};
