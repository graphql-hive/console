import { GraphQLError } from 'graphql';
import { retentionBoundary, retentionDays } from '../world/traffic';
import type { OrganizationNode } from '../world/world';

/** Refuses a usage read that starts before the organization's retention, with the API's own error. */
export function withinRetention(organization: OrganizationNode, from: number, now: Date): void {
  const { plan } = organization.data;
  if (from < retentionBoundary(now, plan)) {
    const retentionInDays = retentionDays[plan];
    throw new GraphQLError(
      `This range starts before the organization's retention of ${retentionInDays} days.`,
      { extensions: { code: 'PERIOD_OUTSIDE_RETENTION', retentionInDays } },
    );
  }
}
