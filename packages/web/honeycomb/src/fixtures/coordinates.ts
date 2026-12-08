import type { CoordinateUsagePanelLabels } from '../components/data/coordinate-usage-panel/coordinate-usage-panel';

export const coordinateUsagePanelLabels: CoordinateUsagePanelLabels = {
  selected: 'Selected field',
  requests: 'Requests',
  clients: 'Clients',
  operations: 'Operations',
  publishedBy: 'Published by',
};

/** A deprecated field that still has traffic, as Figma draws it. */
export const coordinateUsed = {
  name: 'User.fullName',
  title: 'Deprecated, but 2 clients still call it.',
  body: 'Deprecation reason: Use displayName. Removing it now would break 3 operations.',
  requests: '9.7K',
  clients: '2',
  operations: '3',
  clientItems: [
    { label: 'admin-app', value: '81%', share: 0.81 },
    { label: 'web', value: '19%', share: 0.19 },
  ],
  operationItems: [
    { hash: 'a41c', name: 'AccountMenu', requests: '7.9K' },
    { hash: '02be', name: 'MemberList', requests: '1.6K' },
    { hash: '77d0', name: 'InviteDialog', requests: '212' },
  ],
  publishedBy: {
    subgraph: 'users',
    note: 'subgraph · line 6 of its SDL',
    metadata: ['owner: accounts', 'pii: name'],
  },
  link: { href: '#type-user', children: 'Open the type' },
};

/** A field with no traffic in the period. */
export const coordinateUnused = {
  name: 'User.legacyId',
  title: 'Not queried in the last 7 days.',
  body: 'This field is currently not in use. This field is not used by any client.',
  requests: '0',
  clients: '0',
  operations: '0',
  publishedBy: {
    subgraph: 'users',
    note: 'subgraph · line 7 of its SDL',
    metadata: ['owner: accounts', 'pii: name'],
  },
  link: { href: '#type-user', children: 'Open the type' },
};
