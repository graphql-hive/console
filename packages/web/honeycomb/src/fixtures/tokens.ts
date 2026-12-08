import type { TicketEntry } from '../components/blocks/ticket-list/ticket-list';
import type { TokenEntry } from '../components/blocks/token-list/token-list';

/** The access tokens of `acme` that expire in the next 30 days. */
export const expiringTokens: TokenEntry[] = [
  { name: 'ci-publish', expires: 'in 6 days', href: '#/acme/settings/access-tokens/ci-publish' },
  {
    name: 'schema-check-bot',
    expires: '30 Nov',
    href: '#/acme/settings/access-tokens/schema-check-bot',
  },
];

/** Tokens that stretch a row: a long name, and one that is not a link. */
export const expiringTokensEdge: TokenEntry[] = [
  {
    name: 'storefront-api-production-usage-reporting-and-schema-publish-token',
    expires: 'in 6 days',
    href: '#/acme/settings/access-tokens/long',
  },
  { name: 'schema-check-bot', expires: '30 Nov' },
];

/** The open support tickets of `acme`. */
export const openTickets: TicketEntry[] = [
  {
    title: 'Composition times out on large publish',
    meta: 'Waiting on you · updated 2 h ago',
    href: '#/acme/support/1042',
  },
];

/** Tickets that stretch a row: several, a long subject, a missing line, one that is not a link. */
export const openTicketsEdge: TicketEntry[] = [
  {
    title: 'Composition times out when publishing the checkout subgraph with more than 4,000 types',
    meta: 'Waiting on Hive support since the reply on Friday · updated 2 h ago',
    href: '#/acme/support/long',
  },
  { title: 'Usage reports missing for 12 Nov', href: '#/acme/support/1038' },
  { title: 'Invoice address change', meta: 'Waiting on you · updated 3 days ago' },
];
