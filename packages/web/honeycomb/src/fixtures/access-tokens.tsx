import { Link } from '@graphql-hive/honeycomb-primitives';
import type { TokenRow, TokensBlockLabels } from '../components/blocks/tokens/tokens-block';
import type { TokenKindRow } from '../components/blocks/tokens/which-token-block';

/** What a token's row and its details sheet say about it. */
export const tokenWords = {
  kinds: {
    OrganizationAccessToken: 'Organization',
    ProjectAccessToken: 'Project',
    PersonalAccessToken: 'Personal',
  },
  inProject: (kind: string, project: string) => `${kind} · ${project}`,
  start: (firstCharacters: string) => `${firstCharacters}••••`,
  never: 'Never',
  expired: (day: string) => `Expired ${day}`,
  access: {
    all: 'All resources: every project and target, including ones created later.',
    selected: (projects: readonly string[]) => `Selected resources: ${projects.join(', ')}.`,
    none: 'No resources.',
    targets: (targets: readonly string[]) => `Targets of this project: ${targets.join(', ')}.`,
    everyTarget: 'Every target of this project, including ones created later.',
  },
} as const;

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
    scope: { label: 'Project · storefront-api', tone: 'borage' },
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
    scope: { label: 'Project · inventory', tone: 'borage' },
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
      title: 'No tokens for storefront-api yet',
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

const shownOnce = 'It is shown once, right after you create it.';

/** The wording of the Access Tokens page and the Access token management flow. */
/** The wording of Figma's Project access tokens page around the blocks. */
export const projectAccessTokens = {
  overline: 'Project',
  title: 'Access Tokens',
  lede: 'Tokens that can reach storefront-api and nothing else.',
  ledeFor: (project: string) => `Tokens that can reach ${project} and nothing else.`,
  // The permission's title is the API's: organization-member-permissions.ts. The API needs it to
  // list the tokens as well as to change them.
  noAccess:
    'You need the Manage project access token permission to see this project’s access tokens. An organization admin can add it to your role.',
};

export const accessTokens = {
  organization: 'acme',
  overline: 'Organization',
  title: 'Access Tokens',
  lede: 'For the CLI, CI and gateways. A token can do only what it was given, and only where it was given.',
  newToken: 'New token',
  // Figma hides the page without the permission: a stand-in that names it.
  noAccess:
    'You need the Manage organization access tokens permission to see access tokens. An organization admin can add it to your role.',
  noPermission: 'You need the Manage organization access tokens permission to do this.',
  filter: { name: 'Scope', organization: 'Organization', project: 'Project' },
  form: {
    title: {
      organization: 'New access token',
      project: 'New access token',
      personal: 'New personal access token',
    },
    description: {
      organization: `A token can do only what is allowed here, and only where it has access. ${shownOnce}`,
      project: `For storefront-api. A project token offers only the permissions that apply inside a project. ${shownOnce}`,
      personal: `The token acts as you in one organization and can never do more than your role there. ${shownOnce}`,
    },
    progress: 'Progress',
    steps: { details: 'Details', access: 'Access', permissions: 'Permissions', review: 'Review' },
    organization: 'Organization',
    organizationHelp: 'A personal token works in one organization.',
    name: 'Name',
    namePlaceholder: {
      organization: 'CI publish',
      project: 'CI publish',
      personal: 'Local development',
    },
    // Figma draws no errors, no dependent permission and no failed create: stand-ins.
    nameMissing: 'Give the token a name.',
    needs: (permission: string) => `Needs ${permission}.`,
    failed: 'Couldn’t create the token. Try again.',
    about: 'Description',
    aboutPlaceholder: 'What this token is for',
    expires: 'Expires',
    none: 'None',
    access: 'Access',
    accessOptions: { all: 'All resources', selected: 'Selected resources' },
    accessHelp: {
      all: 'The permissions apply to every project and target, including ones created later.',
      selected:
        'The permissions apply only to what is listed. A project line covers all of its targets, including ones created later.',
      project:
        'A project token reaches storefront-api only. Edit the line to narrow it to single targets.',
    },
    permissions: 'Permissions',
    permissionsHelp: {
      organization: 'A permission that depends on another stays off until that one is allowed.',
      project: 'A permission that depends on another stays off until that one is allowed.',
      personal:
        'A permission that depends on another stays off until that one is allowed. Greyed-out permissions are ones your role in acme doesn’t have.',
    },
    locked: 'Your role in acme doesn’t have this permission.',
    allowed: (on: number, of: number) => `${on} of ${of} allowed`,
    nothingAllowed: 'Nothing allowed',
    cancel: 'Cancel',
    back: 'Back',
    next: 'Next',
    submit: 'Create token',
  },
  created: {
    title: 'Token created',
    description: 'Copy it now. It is not stored in a readable form and won’t be shown again.',
    token: 'hvo1/N2MxZjBjNWUtMmI2YS00ZDBlLTlhNDE6c2VjcmV0',
    acknowledge: 'I have copied this token',
    copy: 'Copy token',
    copied: 'Token copied',
    done: 'Done',
  },
  details: {
    description: (token: string, created: string) =>
      `Organization token ${token}, created ${created}. A token can’t be edited: revoke it and create a new one.`,
    created: '2 Oct 2026',
    about: 'Reports usage from the production gateways.',
    access: 'All resources: every project and target, including ones created later.',
    help: 'Only the groups this token has permissions in are listed.',
    close: 'Close',
    revoke: 'Revoke token',
  },
  delete: 'Delete',
  revoke: {
    action: 'Revoke',
    title: (name: string) => `Revoke ${name}?`,
    body: 'Anything using this token stops working at once. This can’t be undone; create a new token to replace it.',
    cancel: 'Cancel',
    submit: 'Revoke token',
    done: (name: string) => `${name} revoked`,
  },
  deleted: (name: string) => `${name} deleted`,
};
