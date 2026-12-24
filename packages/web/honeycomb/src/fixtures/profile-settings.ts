import type { HiddenItem } from '../components/blocks/profile/hidden-items-block';
import type {
  PersonalToken,
  PersonalTokenOrganization,
  PersonalTokensBlockLabels,
} from '../components/blocks/profile/personal-tokens-block';
import type { Preference } from '../components/blocks/profile/preferences-block';

/** The wording of Profile settings, its toasts and its token dialogs. */
export const profileSettings = {
  overline: 'Your account',
  title: 'Profile settings',
  lede: 'Your name, and what your bell and Activity show. These follow you across every organization.',
  close: 'Close',
  // In foundry there is nowhere to go back to.
  closed: 'Close goes back to where you were.',
  // Figma draws no page that failed to load: a stand-in.
  failed: 'Couldn’t load your profile settings. Nothing was changed.',
  retry: 'Try again',
  profile: {
    title: 'Profile',
    fullName: 'Full name',
    displayName: 'Display name',
    save: 'Save Changes',
    // Figma draws no result of saving, and no rejected name: stand-ins.
    saved: 'Profile saved',
    saveFailed: 'Couldn’t save your profile. Try again.',
    fullNameMissing: 'Enter your full name.',
    displayNameMissing: 'Enter a display name.',
  },
  bell: {
    title: 'Bell',
    description: 'When the dot on the bell appears for you.',
  },
  activity: {
    title: 'Activity',
    description:
      'Which kinds of entries show in your bell and on the Activity page, in every organization. Things that need attention always appear.',
  },
  // Figma draws no failed switch: a stand-in.
  preferenceFailed: (title: string) => `Couldn’t save “${title}”. It is back to how it was.`,
  hidden: {
    title: 'Hidden items',
    description:
      'Banners you’ve closed and Getting started rows you’ve hidden. A banner is hidden for one target, Getting started for one organization. Show one again to bring it back.',
    empty: 'You haven’t hidden anything.',
    showAgain: 'Show again',
    // Figma draws no result of Show again: a stand-in.
    shown: (title: string) => `${title} is showing again`,
  },
  tokens: {
    create: 'Create token',
    count: (tokens: number, expired: number) =>
      tokens === 0
        ? 'No tokens yet'
        : `${tokens} ${tokens === 1 ? 'token' : 'tokens'}${expired ? `, ${expired} expired` : ''}`,
    cannotCreate: (organization: string) =>
      `Your role in ${organization} can’t create personal access tokens.`,
    stopped: (organization: string) =>
      `Your role in ${organization} no longer allows personal access tokens, so these have stopped working.`,
    notWorking: 'not working',
    // Figma draws the button on a token's row and not its menu: a stand-in.
    menu: (name: string) => `Actions for ${name}`,
    details: 'Token details',
    revoke: 'Revoke token',
    remove: 'Delete token',
    created: 'hvu1/N2MxZjBjNWUtMmI2YS00ZDBlLTlhNDE6c2VjcmV0',
    detailsDescription: (organization: string, token: string) =>
      `Personal token ${token} in ${organization}. A token can’t be edited: revoke it and create a new one.`,
    about: 'For running the CLI from my laptop.',
    access: 'All resources: every project and target, including ones created later.',
  },
};

/** The lines of a token's row and a hidden item's row, from what the API says about them. */
export const profileWords = {
  tokenSubtitle: (start: string, created: string) => `${start}… · created ${created}`,
  expires: (day: string) => `expires ${day}`,
  expired: (day: string) => `expired ${day}`,
  noExpiry: 'no expiry',
  never: 'Never',
  expiredOn: (day: string) => `Expired ${day}`,
  gettingStarted: 'Getting started',
  banners: {
    'conditional-breaking-changes-off': 'Conditional Breaking Changes is off',
  } as Record<string, string>,
  hidden: (place: string, day: string) => `${place} · hidden ${day}`,
  dismissed: (place: string, day: string) => `${place} · dismissed ${day}`,
};

export const personalTokensBlockLabels: PersonalTokensBlockLabels = {
  title: 'Personal access tokens',
  description: [
    'Tokens that act as you, for local development and the CLI. Each one belongs to one organization and can do no more than your role there allows.',
    'A token stops working if your role loses the permission to create personal access tokens. For CI and gateways, use an organization or project access token instead.',
  ],
  loading: 'Loading tokens…',
  error: 'Couldn’t load your personal access tokens.',
  retry: 'Try again',
};

export const bellPreferences: Preference[] = [
  {
    id: 'attention-only',
    title: 'Only for things that need attention',
    description:
      'Firing alerts, failed checks and usage limits. Turn this off to show the dot for every new entry.',
    on: true,
  },
];

export const activityPreferences: Preference[] = [
  {
    id: 'schema',
    title: 'Schema',
    description: 'Publishes, checks, composition failures and proposals',
    on: true,
  },
  {
    id: 'alerts',
    title: 'Alerts',
    description: 'Alerts firing and recovering, and notification channels that fail to deliver',
    on: true,
  },
  {
    id: 'organization',
    title: 'Organization',
    description: 'Members joining the organization',
    on: true,
  },
];

export type HiddenItemFixture = Omit<HiddenItem, 'action'>;

export const hiddenItems: HiddenItemFixture[] = [
  { id: 'getting-started', title: 'Getting started', description: 'acme · hidden 21 Nov 2026' },
  {
    id: 'banner-production',
    title: 'Conditional Breaking Changes is off',
    description: 'acme / storefront-api / production · dismissed 20 Nov 2026',
  },
  {
    id: 'banner-staging',
    title: 'Conditional Breaking Changes is off',
    description: 'acme / storefront-api / staging · dismissed 18 Nov 2026',
  },
];

export type PersonalTokenFixture = Omit<PersonalToken, 'menu'> & {
  /** The start of the token, for its details. */
  token: string;
  /** As the details sheet words it: "2 Jan 2027", "Never". */
  expiry: string;
};

export type PersonalTokenOrganizationFixture = Omit<
  PersonalTokenOrganization,
  'summary' | 'action' | 'tokens'
> & {
  /** Whether the person's role there may create personal tokens. */
  canCreate: boolean;
  tokens: PersonalTokenFixture[];
};

const local: PersonalTokenFixture = {
  id: 'local',
  title: 'Local development',
  subtitle: 'aB3k9… · created 2 Oct 2026',
  expires: 'expires 2 Jan 2027',
  token: 'aB3k9…',
  expiry: '2 Jan 2027',
};

const laptop: PersonalTokenFixture = {
  id: 'laptop',
  title: 'Laptop CLI',
  subtitle: 'x7Qm2… · created 14 Aug 2026',
  expires: 'no expiry',
  token: 'x7Qm2…',
  expiry: 'Never',
};

const others: PersonalTokenOrganizationFixture[] = [
  { id: 'demo-federation', name: 'demo-federation', canCreate: true, tokens: [] },
  { id: 'beta', name: 'beta', canCreate: false, tokens: [] },
];

/** Figma's three organizations, under the names the other fixtures use. */
export const personalTokenOrganizations: Record<
  'list' | 'expired token' | 'role lost the permission' | 'long names',
  PersonalTokenOrganizationFixture[]
> = {
  list: [{ id: 'acme', name: 'acme', canCreate: true, tokens: [local, laptop] }, ...others],
  'expired token': [
    {
      id: 'acme',
      name: 'acme',
      canCreate: true,
      tokens: [
        { ...local, expires: 'expired 12 Nov 2026', expiry: 'Expired 12 Nov 2026', expired: true },
        laptop,
      ],
    },
  ],
  'role lost the permission': [
    {
      id: 'acme',
      name: 'acme',
      canCreate: false,
      stopped: true,
      tokens: [
        { ...local, expires: profileSettings.tokens.notWorking },
        { ...laptop, expires: profileSettings.tokens.notWorking },
      ],
    },
  ],
  'long names': [
    {
      id: 'long',
      name: 'the-graphql-platform-team-of-a-company-with-a-very-long-organization-slug',
      canCreate: true,
      tokens: [
        {
          ...local,
          title:
            'Local development on the laptop I use for the storefront, the gateway and every schema check',
        },
        laptop,
      ],
    },
    ...others,
  ],
};
