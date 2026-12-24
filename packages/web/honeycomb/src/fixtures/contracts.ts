import type { ContractRow } from '../components/blocks/contracts/contracts-block';

export type ContractData = Omit<ContractRow, 'menu' | 'unreachable'> & {
  removeUnreachable: boolean;
};

export const contractRows: ContractData[] = [
  {
    id: 'public-api',
    name: 'public-api',
    includedTags: ['public'],
    excludedTags: ['internal'],
    removeUnreachable: true,
    created: '12 Mar 2026',
  },
  {
    id: 'partner',
    name: 'partner',
    includedTags: ['public', 'partner'],
    excludedTags: [],
    removeUnreachable: true,
    created: '4 Jun 2026',
  },
  {
    id: 'internal',
    name: 'internal',
    includedTags: [],
    excludedTags: ['experimental'],
    removeUnreachable: false,
    created: '18 Sep 2026',
  },
];

/** The tags the latest schema version uses, which the tag fields offer. */
export const schemaTags = ['internal', 'mobile', 'partner', 'public'];

export const contracts = {
  overline: 'Schema',
  title: 'Contracts',
  lede: 'Each contract is a graph of its own, made from the part of production’s graph that its tags select.',
  docs: { children: 'How contracts work', href: 'https://example.com/docs/contracts' },
  create: 'New contract',
  cantCreate: {
    title: 'You can’t create contracts',
    reason: 'Creating one needs permission to modify this target’s settings.',
  },
  unreachable: { removed: 'Removed', kept: 'Kept' },
  today: '10 Dec 2026',
  block: {
    title: 'Contracts',
    columns: {
      contract: 'Contract',
      included: 'Included tags',
      excluded: 'Excluded tags',
      unreachable: 'Unreachable types',
      created: 'Created',
      actions: 'Actions',
    },
    noTags: 'None',
    menu: (name: string) => `Actions for ${name}`,
    empty: {
      title: 'No contracts yet',
      body: 'A contract publishes part of this graph as its own graph.',
      action: 'New contract',
    },
    // Figma draws no loading list and no failed load.
    loading: 'Loading contracts…',
    error: 'The contracts couldn’t be loaded. Nothing was changed.',
    retry: 'Retry',
  },
  menu: { connect: 'Connect a gateway', edit: 'Edit contract…', delete: 'Delete contract…' },
  form: {
    new: {
      title: 'New contract',
      description: 'Its first version is published with the next version of the schema.',
      submit: 'Create contract',
      nameHelp: 'Letters, numbers, - and _. Gateways fetch the contract by this name.',
      // Figma draws no confirmation.
      done: (name: string) => `${name} created`,
    },
    edit: {
      title: (name: string) => `Edit ${name}`,
      description:
        'Takes effect with the next version of the schema. Changing tags can take fields away from the gateways and clients that use this contract.',
      submit: 'Save',
      nameHelp: 'Can’t change: gateways fetch the contract by this name.',
      done: (name: string) => `${name} saved`,
    },
    name: 'Name',
    included: 'Included tags',
    excluded: 'Excluded tags',
    placeholder: 'Add a tag',
    tagsHelp: 'From the latest version, or type one and press Enter.',
    removeUnreachable: 'Remove unreachable types from the API schema',
    cancel: 'Cancel',
    suggestions: 'Tags in the latest version',
    remove: (tag: string) => `Remove ${tag}`,
    nameTaken: 'Must be unique across all target contracts.',
    noTags: 'Add at least one included or excluded tag.',
    // Figma draws no empty name and no failed save.
    noName: 'Give the contract a name.',
    failed: 'The contract couldn’t be saved. Try again.',
  },
  delete: {
    title: (name: string) => `Delete ${name}?`,
    body: 'This permanently deletes the contract, its history, checks, approvals and CDN artifacts. A gateway that reads its supergraph will stop getting one.',
    cancel: 'Cancel',
    submit: 'Delete contract',
    done: (name: string) => `${name} deleted`,
  },
};
