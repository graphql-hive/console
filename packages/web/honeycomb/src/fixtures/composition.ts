import type { CompositionTargetsLabels } from '../components/blocks/composition/composition-targets';
import type { LocalCompositionRow } from '../components/blocks/composition/local-composition';
import type { CompositionError } from '../components/data/composition-errors/composition-errors';
import { dataBlockLabels, plural } from './labels';

/** Where a target stands on a composition version, as the Targets block says it. */
export const compositionStatusWords = {
  noSchema: 'No schema yet',
  ready: 'Ready',
  notTried: 'Not tried',
  fails: (errors: number) => `Fails, ${plural(errors, 'error')}`,
  contractsFail: (count: number) => `${plural(count, 'contract')} fail${count === 1 ? 's' : ''}`,
};

const v1 = 'Composition 1';
const v2 = 'Composition 2';
const legacy = 'Legacy v1';
const projectDefault = 'Project default';

type Tone = 'success' | 'danger' | 'warning' | 'neutral';

/** A target as the fixtures hold it. The screen adds the Setting menu and the Try button. */
export type CompositionTargetSeed = {
  id: string;
  name: string;
  composesOn: string;
  status: { tone: Tone; label: string };
  setting: string;
  errors?: readonly CompositionError[];
  /** The next version hasn't been tried on it. */
  untried?: boolean;
  /** Moving it changes what a contract serves. */
  changes?: boolean;
};

export const deprecationError: CompositionError = {
  message:
    'Interface field Product.sku is not deprecated, so implementation field Book.sku must not be deprecated.',
  code: 'INVALID_GRAPHQL',
  locations: [
    { label: 'Interface field', coordinate: 'Product.sku', subgraph: 'catalog' },
    { label: 'Deprecated field', coordinate: 'Book.sku', subgraph: 'inventory' },
  ],
  fix: 'Deprecate Product.sku in catalog, or remove @deprecated from Book.sku in inventory.',
};

const shareable: CompositionError = {
  message:
    'Non-shareable field Order.total is resolved from multiple subgraphs: it is resolved from subgraphs checkout and billing.',
  code: 'INVALID_FIELD_SHARING',
  locations: [
    { label: 'Field', coordinate: 'Order.total', subgraph: 'checkout' },
    { label: 'Field', coordinate: 'Order.total', subgraph: 'billing' },
  ],
  fix: 'Mark Order.total as @shareable in checkout and billing, or resolve it from one of them.',
};

const target = (
  name: string,
  composesOn: string,
  tone: Tone,
  label: string,
  setting: string,
  extra: Partial<CompositionTargetSeed> = {},
): CompositionTargetSeed => ({
  id: name,
  name,
  composesOn,
  status: { tone, label },
  setting,
  ...extra,
});

const ready = (name: string) => target(name, v2, 'success', 'Ready', v2);
const onNext = [ready('development'), ready('staging')];
const fails = { errors: [deprecationError] };

const manyNames = [
  'billing-staging',
  'catalog-production',
  'catalog-staging',
  'identity-production',
  'identity-staging',
  'inventory-production',
  'inventory-staging',
  'orders-production',
  'orders-staging',
  'payments-production',
  'payments-staging',
  'preview',
  'reviews-production',
  'reviews-staging',
  'shipping-production',
  'shipping-staging',
];

export const compositionTargets = {
  'up to date': [
    target('development', v2, 'success', 'Today 14:02', projectDefault),
    target('staging', v2, 'success', 'Yesterday', projectDefault),
    target('production', v2, 'success', '18 Nov', projectDefault),
    target('preview', v2, 'neutral', 'No schema yet', projectDefault),
  ],
  fails: [...onNext, target('production', v1, 'danger', 'Fails, 1 error', projectDefault, fails)],
  ready: [
    ...onNext,
    target('production', v1, 'success', 'Ready', projectDefault, { changes: true }),
  ],
  moved: [...onNext, ready('production')],
  'moved and failing': [
    target('development', v2, 'success', 'Composes', projectDefault),
    target('staging', v2, 'success', 'Composes', projectDefault),
    target('production', v2, 'danger', 'Fails, 1 error', projectDefault, fails),
  ],
  'contract fails': [
    ...onNext,
    target('production', v1, 'warning', '1 contract fails', projectDefault),
  ],
  'many targets': [
    target('checkout-production', v1, 'danger', 'Fails, 2 errors', projectDefault, {
      errors: [deprecationError, shareable],
    }),
    target('production', v1, 'danger', 'Fails, 1 error', projectDefault, fails),
    target('search-production', v1, 'danger', 'Fails, 1 error', projectDefault, fails),
    target('billing-production', v1, 'success', 'Ready', projectDefault),
    ready('checkout-staging'),
    ready('development'),
    ready('search-staging'),
    ready('staging'),
    ...manyNames.map((name, index) =>
      index % 4 === 0 ? target(name, v1, 'success', 'Ready', projectDefault) : ready(name),
    ),
  ],
  incremental: [
    target('development', v2, 'success', 'Today 14:02', projectDefault),
    target('staging', v2, 'success', 'Yesterday', projectDefault),
    target('production', legacy, 'success', '18 Nov', legacy),
    target('preview', v2, 'neutral', 'No schema yet', projectDefault),
  ],
  'no schema': ['development', 'staging', 'production'].map(name =>
    target(name, v2, 'neutral', 'No schema yet', projectDefault),
  ),
  'not tried': [
    ...onNext,
    target('production', v1, 'neutral', 'Not tried', projectDefault, { untried: true }),
  ],
} satisfies Record<string, readonly CompositionTargetSeed[]>;

const cli = (onNext: string, onCurrent: string): LocalCompositionRow[] => [
  { cli: '0.68.8 and later', composesOn: v2, sameAs: onNext },
  { cli: '0.68.7 and earlier', composesOn: v1, sameAs: onCurrent },
];

export const localCompositionRows = {
  'all targets': cli('all targets', 'none'),
  split: cli('development, staging', 'production'),
  'many targets': cli('16 targets', '8 targets'),
  incremental: cli('development, staging, preview', 'none'),
};

export const localCompositionText = {
  labels: {
    title: 'Local composition',
    columns: { cli: 'CLI', composesOn: 'Composes on', sameAs: 'Same as' },
  },
  description:
    'hive dev composes on your machine with the version your CLI ships with, so it can disagree with Hive. Add --remote to compose with this project’s settings instead.',
  otherMethod:
    'hive dev composes on your machine with Hive’s Federation v2 library, not with this method. Add --remote to compose with this project’s settings instead.',
};

const targetsLabels = (status: string): CompositionTargetsLabels => ({
  title: 'Targets',
  columns: { target: 'Target', composesOn: 'Composes on', status, setting: 'Setting' },
  errors: 'Composition errors',
  searchPlaceholder: 'Find a target',
  search: 'Find a target',
  clearSearch: 'Clear search',
  noMatch: 'No target matches.',
  loadMore: 'Load more',
  block: dataBlockLabels('Targets'),
});

export const compositionTargetsLabels = {
  quiet: targetsLabels('Last composed'),
  next: targetsLabels(`On ${v2}`),
};

export const compositionVersions = {
  current: { name: v2, build: '0.27.3' },
  next: { name: v1, build: '0.27.1' },
  options: [
    { value: v1, label: v1, build: '0.27.1' },
    { value: v2, label: v2, build: '0.27.3' },
  ],
};

type BannerAction = 'report' | 'move' | 'retry';
type BannerTone = 'info' | 'success' | 'warning' | 'danger';

const banner = (tone: BannerTone, text: string, action?: BannerAction, label?: string) => ({
  tone,
  text,
  action,
  label,
});

const due = '15 Jan 2027';
const seeReport = 'See report';

export const compositionBanners = {
  fails: banner(
    'warning',
    `production doesn’t compose on ${v2} yet. It moves to the new version on ${due}.`,
    'report',
    seeReport,
  ),
  ready: banner(
    'success',
    `Every target is ready for ${v2}. production moves to it on ${due}.`,
    'move',
    'Move production',
  ),
  moving: banner(
    'success',
    `Every target is ready for ${v2}. production moves to it on ${due}.`,
    'move',
    'Moving…',
  ),
  'couldn’t move': banner(
    'danger',
    `production wasn’t moved. Hive couldn’t save the change. It still composes on ${v1}.`,
    'retry',
    'Try again',
  ),
  'moved and failing': banner(
    'danger',
    `production moved to ${v2} and no longer composes. Its last supergraph is still served. New publishes can’t replace it until 1 error is fixed.`,
    'report',
    seeReport,
  ),
  'contract fails': banner(
    'warning',
    `production’s partner contract fails on ${v2}. From ${due} it keeps its last supergraph, and checks fail.`,
    'report',
    seeReport,
  ),
  'many targets': banner(
    'warning',
    `3 of 24 targets don’t compose on ${v2} yet. They move to the new version on ${due}.`,
    'report',
    seeReport,
  ),
  incremental: banner(
    'info',
    'production still composes on Legacy v1. Move targets to Native one at a time. Experimental.',
    'report',
    seeReport,
  ),
  'legacy ready': banner(
    'info',
    'Native composition is ready for this project. All 3 targets compose on it, with the same supergraph.',
    'report',
    seeReport,
  ),
  'self-hosted': banner(
    'warning',
    `production doesn’t compose on ${v2} yet. It moves to the new version when you install the next major release of Hive.`,
    'report',
    seeReport,
  ),
  'self-hosted moved': banner(
    'danger',
    `production moved to ${v2} with this release of Hive, and no longer composes. Its last supergraph is still served. New publishes can’t replace it until 1 error is fixed.`,
    'report',
    seeReport,
  ),
  'couldn’t load': banner(
    'danger',
    'Couldn’t load composition settings. Try again in a moment.',
    'retry',
    'Try again',
  ),
};

const note = (title: string, body: string, link?: string) => ({ title, body, link });

const whatChanges = note(
  'What a version changes',
  'A new version is the only place where a graph that composes can start to fail, or its output can change. Fixes inside a version arrive on their own.',
);
const moving = note(
  'Moving a target',
  'Hive recomposes it right away and adds a version to History. If it doesn’t compose, the last supergraph is still served.',
);
const releaseNotes = 'Release notes';

export const compositionNotes = {
  quiet: [
    whatChanges,
    note('Key dates', `${v2} is the current version. Nothing is due.`, releaseNotes),
  ],
  'next version': [
    whatChanges,
    moving,
    note(
      'Key dates',
      `${v2} is the default from ${due}. From 8 Jan you can’t switch back to ${v1}.`,
      releaseNotes,
    ),
  ],
  moved: [whatChanges, note('Key dates', `Every target moved to ${v2} on ${due}.`, releaseNotes)],
  'self-hosted': [
    whatChanges,
    moving,
    note(
      'Key releases',
      `${v2} is the default from the next major release of Hive, and ${v1} is removed in the one after.`,
      releaseNotes,
    ),
  ],
  'self-hosted moved': [
    whatChanges,
    note(
      'Key releases',
      `Targets moved to ${v2} with this release. ${v1} is removed in the next major release of Hive.`,
      releaseNotes,
    ),
  ],
  external: [
    note(
      'External composition',
      'Hive sends the subgraphs to your endpoint on every check and publish.',
      'Read the docs',
    ),
  ],
  'method only': [whatChanges],
};

export type CompositionMethodName = 'native' | 'external' | 'legacy';

export const compositionMethod = {
  labels: { title: 'Method', methods: 'Composition method' },
  options: [
    { value: 'native', label: 'Native' },
    { value: 'external', label: 'External' },
    { value: 'legacy', label: legacy },
  ] satisfies { value: CompositionMethodName; label: string }[],
  names: { native: 'Native', external: 'External', legacy } satisfies Record<
    CompositionMethodName,
    string
  >,
  description: {
    native:
      'Hive composes your subgraphs with its own Federation v2 library. Recommended for most projects.',
    external: 'Your own endpoint composes the subgraphs. For custom composition logic.',
    legacy: 'Federation v1. Not recommended: move to Native when you can.',
  } satisfies Record<CompositionMethodName, string>,
  /** Looking at a method that isn't in use. Native says where things stand with a check instead. */
  looking: {
    external: (inUse: string) =>
      `Your own endpoint composes the subgraphs. For custom composition logic. ${inUse} stays in use until you choose Use External.`,
    legacy: (inUse: string) =>
      `Federation v1. Not recommended. ${inUse} stays in use until you choose Use Legacy v1.`,
  },
  use: (method: string) => `Use ${method}`,
  endpoint: {
    label: 'HTTP endpoint',
    help: 'Hive sends a POST request to it.',
    placeholder: 'https://',
    value: 'https://compose.acme.dev/compose',
    invalid: 'Invalid URL',
  },
  secret: {
    label: 'Secret',
    help: 'Signs the request. Type it again to save a change.',
    newHelp: 'Signs the request, so your endpoint can verify it.',
    placeholder: 'Secret',
    short: 'Too short',
  },
  save: 'Save',
  runTest: 'Run test',
  test: {
    available: { tone: 'success', label: 'Service is available' },
    testing: { tone: 'neutral', label: 'Testing…' },
    failed: { tone: 'danger', label: 'Test failed' },
  },
  testError:
    'Your endpoint didn’t answer. A network error occurred during external composition: "ECONNREFUSED connect ECONNREFUSED 10.0.0.12:3000"',
  check: {
    compatible: {
      tone: 'success',
      label: 'Compatible. All 3 targets have the same supergraph.',
      action: seeReport,
    },
    'not compatible': {
      tone: 'danger',
      label: 'Not compatible yet. 2 of 3 targets have a different supergraph.',
      action: seeReport,
    },
    checking: { tone: 'neutral', label: 'Checking compatibility…', action: undefined },
    'nothing to check': {
      tone: 'neutral',
      label: 'Nothing to check. No target has a schema yet.',
      action: undefined,
    },
    failed: { tone: 'danger', label: 'Couldn’t check compatibility.', action: 'Check again' },
  },
  link: 'Compatibility with other composition libraries',
} as const;

export const compositionPage = {
  overline: 'Project',
  title: 'Composition',
  lede: 'How Hive composes your subgraphs into a supergraph, for checks and for publishes.',
  version: {
    title: 'Composition version',
    projectDefault,
    legacy: 'Legacy v1 doesn’t get new composition versions. Move to Native to choose one.',
    external:
      'Hive’s composition versions don’t apply here. Your endpoint decides how the subgraphs compose, and when that changes.',
  },
  setting: {
    projectDefault,
    moving: 'Moving…',
    /** Under a version in the Setting menu: "0.27.3 · fails, 1 error". */
    detail: (build: string, status: string) => `${build} · ${status.toLowerCase()}`,
  },
  tryNext: 'Try',
  upgradeReport: 'Upgrade report',
  fullReport: 'Full report',
  cancel: 'Cancel',
  // The permission titles are the API's: organization-member-permissions.ts.
  noPermission: {
    project: 'You need the Modify project settings permission to change this.',
    target: 'You need the Modify target settings permission to change this target.',
  },
  noAccess: {
    title: 'Composition',
    message: 'You need the Describe project permission to see how this project composes.',
  },
  notFederation: {
    title: 'This project doesn’t compose subgraphs.',
    lede: 'Composition is for Federation projects. checkout is a Monolith, so it has one schema and nothing to compose.',
    action: 'Project overview',
  },
  move: {
    title: (name: string) => `Move ${name} to ${v2}?`,
    failing: (name: string) =>
      `${name} doesn’t compose on ${v2}, so every check and publish will fail until 1 error is fixed. The current supergraph stays live.`,
    changes: (name: string) =>
      `The public-api contract gains two arguments. Hive recomposes ${name} right away, and serves the result at once.`,
    plain: (name: string) => `Hive recomposes ${name} right away, and serves the result at once.`,
    anyway: 'Move anyway',
    submit: (name: string) => `Move ${name}`,
  },
  use: {
    external: {
      title: 'Use External composition?',
      body: 'From the next check and publish, your endpoint composes every target. What is served now doesn’t change. Versions set on targets and pins are cleared, and going back to Native uses its current default version.',
    },
    // Figma draws only Use External and says the others ask the same way.
    native: {
      title: 'Use Native composition?',
      body: 'From the next check and publish, Hive composes every target with its Federation v2 library. What is served now doesn’t change. Targets start on the current default version.',
    },
    legacy: {
      title: 'Use Legacy v1 composition?',
      body: 'From the next check and publish, Hive composes every target with Federation v1. What is served now doesn’t change. Versions set on targets and pins are cleared, and going back to Native uses its current default version.',
    },
  },
  toasts: {
    moved: (name: string) => `${name} moved to ${v2}`,
    movedDescription: 'A new version is in History.',
    movedAction: 'Open History',
    methodChanged: (method: string) => `Composition method changed to ${method}`,
    endpointSaved: 'Endpoint saved',
    defaultChanged: (version: string) => `Project default changed to ${version}`,
    settingChanged: (name: string, setting: string) => `${name} set to ${setting}`,
  },
};
