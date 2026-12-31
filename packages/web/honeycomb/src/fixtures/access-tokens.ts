import type { TokenRow, TokensBlockLabels } from '../components/blocks/tokens/tokens-block';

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

/** Figma's Tokens block, organization scope: the organization's own tokens. */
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
    id: 'scim',
    title: 'SCIM provisioning',
    scope: { label: 'Organization' },
    token: 'hvo1/Rw93nC••••',
    expires: 'Never',
    action: revoke,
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

/** Figma's Tokens block, target scope: the target's CDN tokens. */
export const cdnTokens: TokenRow[] = [
  {
    id: 'gateway',
    title: 'Gateway, production',
    token: 'Qm7xLd••••',
    created: '2 Dec 2026',
    action: revoke,
  },
  {
    id: 'edge',
    title: 'Storefront edge cache',
    token: 'Ty62wE••••',
    created: '14 Nov 2026',
    action: revoke,
  },
];

const local: TokenRow = {
  id: 'local',
  title: 'Local CLI',
  scope: { label: 'Personal · Sam Ortiz', tone: 'borage' },
  token: 'hvu1/Hc4pWn••••',
  expires: '1 Jun 2027',
};

/** Figma's Created elsewhere block: what was made elsewhere that can reach each page's place. */
export const elsewhereTokens: Record<TokenPlace, TokenRow[]> = {
  organization: [
    {
      id: 'deploy',
      title: 'Deploy from main',
      scope: { label: 'Project · storefront-api', tone: 'borage' },
      token: 'hvp1/Qm7xLd••••',
      expires: '30 Jan 2027',
      action: revoke,
    },
    { ...local, action: revoke },
    {
      id: 'storefront',
      title: 'Storefront checks',
      scope: { label: 'Project · inventory', tone: 'borage' },
      token: 'hvp1/Jb05sT••••',
      expires: 'Expired 12 Nov',
      expired: true,
      action: { label: 'Delete', onClick: () => {} },
    },
  ],
  project: [...organizationTokens.slice(0, 2).map(({ action: _, ...token }) => token), local],
  target: [
    ...organizationTokens.slice(0, 2).map(({ action: _, ...token }) => token),
    {
      id: 'deploy',
      title: 'Deploy from main',
      scope: { label: 'Project · storefront-api', tone: 'borage' },
      token: 'hvp1/Qm7xLd••••',
      expires: '30 Jan 2027',
    },
  ],
};

/** Where an Access Tokens page is. */
export type TokenPlace = 'organization' | 'project' | 'target';

/** The names a page's wording uses, as nectar or the shell has them. */
export type TokenPlaceNames = { organization: string; project?: string; target?: string };

const columns = {
  title: 'Title',
  scope: 'Scope',
  token: 'Token',
  expires: 'Expires',
  created: 'Created',
  action: 'Actions',
};

const shared = {
  title: 'Tokens',
  columns,
  loading: 'Loading tokens…',
  error: 'Couldn’t load access tokens. No token was changed.',
  retry: 'Try again',
};

/** The Tokens block's words on each Access Tokens page. */
export const tokensBlockLabelsFor = (
  place: TokenPlace,
  names: TokenPlaceNames,
): TokensBlockLabels =>
  place === 'organization'
    ? {
        ...shared,
        empty: {
          title: 'No access tokens yet',
          body: 'Create one for the CLI, CI or a gateway.',
          action: 'New token',
        },
      }
    : place === 'project'
      ? {
          ...shared,
          empty: {
            title: `No tokens for ${names.project} yet`,
            body: 'Create one for CI or a gateway that only needs this project.',
            action: 'New token',
          },
        }
      : {
          ...shared,
          title: 'CDN tokens',
          description: `Read-only, for fetching ${names.target}’s schema and supergraph from the CDN. They don’t expire.`,
          empty: {
            title: `No CDN tokens for ${names.target} yet`,
            body: `Create one for a gateway that fetches ${names.target}’s schema from the CDN.`,
            action: 'New token',
          },
          error: 'Couldn’t load CDN tokens. No token was changed.',
        };

/** The Created elsewhere block's words on each Access Tokens page. */
export const elsewhereLabelsFor = (
  place: TokenPlace,
  names: TokenPlaceNames,
): TokensBlockLabels => ({
  ...shared,
  title: 'Created elsewhere',
  description:
    place === 'organization'
      ? `Project and personal tokens in ${names.organization}. Projects make theirs on their Access Tokens page, members in Profile settings.`
      : place === 'project'
        ? `Organization and personal tokens that can reach ${names.project}. They are managed where they were made.`
        : `Organization and project tokens that can reach ${names.target}. They are managed where they were made.`,
  // Figma draws no empty list: the block is left out.
  empty: { title: '', body: '', action: '' },
});

/** The Tokens block's words, for its previews. */
export const tokensBlockLabels: Record<TokenPlace, TokensBlockLabels> = {
  organization: tokensBlockLabelsFor('organization', { organization: 'acme' }),
  project: tokensBlockLabelsFor('project', { organization: 'acme', project: 'storefront-api' }),
  target: tokensBlockLabelsFor('target', {
    organization: 'acme',
    project: 'storefront-api',
    target: 'production',
  }),
};

/** The wording of Figma's Target access tokens page around the blocks. */
export const targetAccessTokens = {
  overline: 'Target',
  title: 'Access Tokens',
  ledeFor: (target: string) =>
    `CDN tokens and legacy registry tokens for ${target}, and the tokens made elsewhere that can reach it.`,
  // The permission's title is the API's: organization-member-permissions.ts.
  noAccess:
    'You need the Manage CDN access tokens permission to see this target’s access tokens. An organization admin can add it to your role.',
  newToken: 'New token',
  created: 'Token created',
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
  form: {
    title: {
      organization: 'New access token',
      project: 'New access token',
      personal: 'New personal access token',
      cdn: 'New access token',
    },
    description: {
      organization: () =>
        `A token can do only what is allowed here, and only where it has access. ${shownOnce}`,
      project: (names: TokenPlaceNames) =>
        `For ${names.project}. A project token offers only the permissions that apply inside a project. ${shownOnce}`,
      personal: () =>
        `The token acts as you in one organization and can never do more than your role there. ${shownOnce}`,
      cdn: (names: TokenPlaceNames) =>
        `For ${names.target}. A CDN token can only read ${names.target}’s schema and supergraph from the CDN, and it doesn’t expire.`,
    },
    kind: {
      label: 'Kind',
      change: 'Change kind',
      help: 'Legacy registry tokens can’t be made any more.',
      names: { organization: 'Organization', project: 'Project', personal: 'Personal', cdn: 'CDN' },
      uses: {
        organization: 'CI across projects, gateway usage reporting, SCIM',
        project: 'CI for one project',
        personal: 'Acts as you, limited to your role here',
        cdn: 'Read-only, fetches one target’s schema',
      },
      // Figma offers every kind and draws none turned off: where the others are made is a stand-in.
      elsewhere: {
        organization: 'Made on the organization’s Access Tokens page.',
        project: 'Made on a project’s Access Tokens page.',
        personal: 'Made in Profile settings.',
        cdn: 'Made on a target’s Access Tokens page.',
      },
      inPlace: (kind: string, place: string) => `${kind} · ${place}`,
    },
    target: 'Target',
    cdnAccess: 'Read schema and supergraph from the CDN',
    neverExpires: 'Doesn’t expire',
    progress: 'Progress',
    steps: { details: 'Details', access: 'Access', permissions: 'Permissions', review: 'Review' },
    organization: 'Organization',
    organizationHelp: 'A personal token works in one organization.',
    name: 'Name',
    namePlaceholder: {
      organization: 'CI publish',
      project: 'CI publish',
      personal: 'Local development',
      cdn: 'Gateway, production',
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
      project: (project: string) =>
        `A project token reaches ${project} only. Edit the line to narrow it to single targets.`,
    },
    permissions: 'Permissions',
    permissionsHelp: {
      organization: 'A permission that depends on another stays off until that one is allowed.',
      project: 'A permission that depends on another stays off until that one is allowed.',
      personal:
        'A permission that depends on another stays off until that one is allowed. Greyed-out permissions are ones your role in acme doesn’t have.',
      cdn: '',
    },
    locked: 'Your role in acme doesn’t have this permission.',
    allowed: (on: number, of: number) => `${on} of ${of} allowed`,
    nothingAllowed: 'Nothing allowed',
    cancel: 'Cancel',
    back: 'Back',
    next: 'Next',
    submit: 'Create token',
    // Figma's CDN review says Create.
    submitCdn: 'Create',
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
