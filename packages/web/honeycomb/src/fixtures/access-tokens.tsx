import { Link } from '@graphql-hive/honeycomb-primitives';
import type { TokenRow, TokensBlockLabels } from '../components/blocks/tokens/tokens-block';
import type { TokenKindRow } from '../components/blocks/tokens/which-token-block';

const revoke = { label: 'Revoke', onClick: () => {} };

/** Figma's Tokens block, organization scope: every token with what it can reach. */
export const organizationTokens: TokenRow[] = [
  {
    id: 'ci',
    title: 'CI publish',
    scope: { label: 'Organization' },
    token: 'hvo1/8fK2aQ••••',
    expires: 'Never',
    action: revoke,
  },
  {
    id: 'gateway',
    title: 'Gateway usage reporting',
    scope: { label: 'Organization' },
    token: 'hvo1/Zt41mB••••',
    expires: '1 Mar 2027',
    action: revoke,
  },
  {
    id: 'deploy',
    title: 'Deploy from main',
    scope: { label: 'Project · graphql-hive', tone: 'borage' },
    token: 'hvp1/Qm7xLd••••',
    expires: '30 Jan 2027',
    action: revoke,
  },
  {
    id: 'scim',
    title: 'SCIM provisioning',
    scope: { label: 'Organization' },
    token: 'hvo1/Rw93nC••••',
    expires: 'Never',
    action: revoke,
  },
  {
    id: 'storefront',
    title: 'Storefront checks',
    scope: { label: 'Project · storefront-api', tone: 'borage' },
    token: 'hvp1/Jb05sT••••',
    expires: 'Expired 12 Nov',
    expired: true,
    action: { label: 'Delete', onClick: () => {} },
  },
];

/** Figma's Tokens block, project scope: the project's own tokens. */
export const projectTokens: TokenRow[] = [
  {
    id: 'deploy',
    title: 'Deploy from main',
    token: 'hvp1/Qm7xLd••••',
    expires: '30 Jan 2027',
    action: revoke,
  },
  {
    id: 'usage',
    title: 'Usage reporting, production',
    token: 'hvp1/Ty62wE••••',
    expires: 'Never',
    action: revoke,
  },
];

const shared = {
  title: 'Tokens',
  columns: {
    title: 'Title',
    scope: 'Scope',
    token: 'Token',
    expires: 'Expires',
    action: 'Actions',
  },
  loading: 'Loading tokens…',
  error: 'Couldn’t load access tokens. No token was changed.',
  retry: 'Try again',
};

export const tokensBlockLabels: Record<'organization' | 'project', TokensBlockLabels> = {
  organization: {
    ...shared,
    empty: {
      title: 'No access tokens yet',
      body: 'Create one for the CLI, CI or a gateway.',
      action: 'New token',
    },
  },
  project: {
    ...shared,
    empty: {
      title: 'No tokens for graphql-hive yet',
      body: 'Create one for CI or a gateway that only needs this project.',
      action: 'New token',
    },
  },
};

export const projectTokensNote = (
  <>
    Organization tokens can reach this project too. They are listed on the organization’s{' '}
    <Link kind="inline" href="#">
      Access Tokens page
    </Link>
    .
  </>
);

export const whichTokenLabels = {
  title: 'Which token?',
  columns: { kind: 'Kind', use: 'Use it for', where: 'Where it lives' },
};

const kinds = [
  ['Organization', 'CI across projects, gateway usage reporting, SCIM'],
  ['Project', 'CI for one project'],
  ['Personal', 'Local development and the CLI, acting as you'],
  ['CDN', 'Gateways fetching the supergraph'],
  ['Registry (legacy)', 'Older target tokens; revoke only'],
] as const;

const where = {
  organization: [
    'This page',
    'This page, and the project’s Access Tokens',
    'Profile settings',
    'Target › Schema › CDN',
    'Target › Settings',
  ],
  project: [
    'Organization › Access Tokens',
    'This page, and Organization › Access Tokens',
    'Profile settings',
    'Target › Schema › CDN',
    'Target › Settings',
  ],
};

/** Figma's Which token block: the same five kinds, with Where it lives worded for each page. */
export const whichTokenRows: Record<'organization' | 'project', TokenKindRow[]> = {
  organization: kinds.map(([kind, use], index) => ({
    kind,
    use,
    where: where.organization[index],
  })),
  project: kinds.map(([kind, use], index) => ({ kind, use, where: where.project[index] })),
};
