import type { Resolvers } from '../__generated__/types';
import { monthOf, operationsLimit, retentionDays } from '../world/traffic';
import type { OrganizationNode } from '../world/world';

// The limiter counts the calendar month, in UTC.
const thisMonth = (organization: OrganizationNode, now: Date) =>
  monthOf(organization.data, now, now.getUTCFullYear(), now.getUTCMonth());

const exceeded = (organization: OrganizationNode, now: Date) =>
  thisMonth(organization, now).pausedAt != null;

const estimated = (organization: OrganizationNode, now: Date, year: number, month: number) => ({
  operations: monthOf(organization.data, now, year, month - 1).total,
});

export const planUsageResolvers: Resolvers = {
  Query: {
    usageEstimation: (_, { input }, { world, now }) => {
      const organization = world.organization({ slug: input.organizationSlug });
      return organization
        ? estimated(organization, now, input.year, input.month)
        : { operations: 0 };
    },
    // The last twelve months, the current one last.
    monthlyUsage: (_, { selector }, { world, now }) => {
      const organization = world.organization({ slug: selector.organizationSlug });
      return organization
        ? Array.from({ length: 12 }, (_month, index) => {
            const { start, total } = monthOf(
              organization.data,
              now,
              now.getUTCFullYear(),
              now.getUTCMonth() - 11 + index,
            );
            return { date: new Date(start).toISOString().slice(0, 10), total };
          })
        : [];
    },
  },
  Organization: {
    monthlyOperationsLimit: organization => operationsLimit(organization.data),
    isMonthlyOperationsLimitExceeded: (organization, _args, { now }) => exceeded(organization, now),
    usageEstimation: (organization, { input }, { now }) =>
      estimated(organization, now, input.year, input.month),
    rateLimit: (organization, _args, { now }) => ({
      limitedForOperations: exceeded(organization, now),
      operations: operationsLimit(organization.data),
      retentionInDays: retentionDays[organization.data.plan],
    }),
  },
};
