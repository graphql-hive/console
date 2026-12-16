export type SdlLabels = {
  /** The find bar's placeholder and accessible name. */
  search: string;
  noMatches: string;
  /** Off a match: how many there are. */
  matches: (total: number) => string;
  /** On a match: which one it is. */
  matchPosition: (current: number, total: number) => string;
  clearSearch: string;
  previousMatch: string;
  nextMatch: string;
  /** The annotation column's toggle, given the column's heading. */
  showColumn: (label: string | undefined) => string;
  hideColumn: (label: string | undefined) => string;
  /** Names the dot before a message under a line. */
  warning: string;
  error: string;
  copySdl: string;
  copied: string;
  /** In the viewer when there is no SDL. */
  empty: string;
  loading: string;
  /** Names the schema text for assistive technology. */
  viewer: string;
};

export const defaultSdlLabels: SdlLabels = {
  search: 'Search this schema',
  noMatches: 'No matches',
  matches: total => `${total} matches`,
  matchPosition: (current, total) => `${current} of ${total}`,
  clearSearch: 'Clear search',
  previousMatch: 'Previous match',
  nextMatch: 'Next match',
  showColumn: label => `Show ${label ?? 'annotation'} column`,
  hideColumn: label => `Hide ${label ?? 'annotation'} column`,
  warning: 'Warning',
  error: 'Error',
  copySdl: 'Copy SDL',
  copied: 'Copied',
  empty: 'No composed schema yet',
  loading: 'Loading schema…',
  viewer: 'Schema',
};
