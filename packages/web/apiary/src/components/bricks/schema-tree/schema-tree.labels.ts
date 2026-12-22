export type SchemaTreeLabels = {
  noSchema: string;
  query: string;
  mutation: string;
  subscription: string;
  /** The search field's name and the button that opens it. */
  search: string;
  searchPlaceholder: string;
  /** A search that matches nothing under the root type on screen. */
  noMatchTitle: string;
  noMatch: (rootType: string, term: string) => string;
  clearSearch: string;
  closeSearch: string;
  /** The switch between Query, Mutation and Subscription. */
  rootType: string;
  /** The settings button and the popover it opens. */
  settings: string;
  tree: string;
  expand: (name: string) => string;
  collapse: (name: string) => string;
  add: (name: string) => string;
  /** The group under a field that holds its arguments. */
  arguments: string;
  insertion: string;
  insertTypename: string;
  noSubselection: string;
  display: string;
  showReturnTypes: string;
};

export const defaultSchemaTreeLabels: SchemaTreeLabels = {
  noSchema: 'No schema loaded.',
  query: 'Query',
  mutation: 'Mutation',
  subscription: 'Subscription',
  search: 'Search schema',
  searchPlaceholder: 'Search schema…',
  noMatchTitle: 'No fields match',
  noMatch: (rootType, term) =>
    `Nothing under ${rootType} matches "${term}". Check the spelling or try another root type.`,
  clearSearch: 'Clear search',
  closeSearch: 'Close search',
  rootType: 'Root type',
  settings: 'Schema tree settings',
  tree: 'Schema tree view',
  expand: name => `Expand ${name}`,
  collapse: name => `Collapse ${name}`,
  add: name => `Add ${name}`,
  arguments: 'ARGUMENTS',
  insertion: 'Object field insertion',
  insertTypename: 'Insert __typename',
  noSubselection: 'No subselection',
  display: 'Display',
  showReturnTypes: 'Show return types',
};
