import type { SubscriptionProtocol } from '../../transport/types';

/**
 * How a newly inserted object-typed field gets its subselection. `typename`
 * inserts `{ __typename }` (valid immediately); `bare` inserts the field with no
 * subselection, leaving it for the user to fill (schema-invalid until they do,
 * but still parseable so further edits keep working).
 */
export type ObjectFieldInsertionMode = 'typename' | 'bare';

/**
 * How Lab shows the schema beside the documents: `browse` goes one type at a time with
 * descriptions, `classic` is the field tree, and `compose` has no panel because the fields are
 * ticked inside the document.
 */
export type LabView = 'browse' | 'compose' | 'classic';

/** The request options a person keeps for themselves, saved together from Lab settings. */
export type RequestSettings = {
  /** Whether cookies are sent with each request. */
  credentials: 'same-origin' | 'include' | 'omit';
  /** Seconds a query or mutation may take. 0 is no limit. */
  timeoutSeconds: number;
  /** Send queries as GET. Mutations always use POST. */
  useGetForQueries: boolean;
  subscriptionProtocol: SubscriptionProtocol;
};

/**
 * User preferences. Every one is a flat top-level key on purpose: the generated
 * selectors are per key, so a component subscribes to the one preference it
 * reads, and persistence merges keys individually rather than replacing a
 * nested object and dropping newly added defaults. Grouping preferences for
 * display is the settings panel's job.
 */
export type SettingsSlice = {
  objectFieldInsertionMode: ObjectFieldInsertionMode;
  setObjectFieldInsertionMode: (mode: ObjectFieldInsertionMode) => void;
  /**
   * Flips to the other mode. Like the toggle below, this exists because a
   * keyboard shortcut has no current value in hand; it stays a toggle rather
   * than a cycle only as long as there are two modes.
   */
  toggleObjectFieldInsertionMode: () => void;

  /** Show each field's return type, and each argument's input type, on its row. */
  showFieldTypes: boolean;
  setShowFieldTypes: (show: boolean) => void;
  /**
   * Kept alongside the setter because a keyboard shortcut has no current value
   * in hand, and reading one through a closure would go stale.
   */
  toggleShowFieldTypes: () => void;

  setRequestSettings: (settings: RequestSettings) => void;

  /** The view Lab is in. Not kept between visits: a host opens Lab where it chooses. */
  view: LabView;
  setView: (view: LabView) => void;
} & RequestSettings;
