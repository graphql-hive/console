import type { themes } from '@graphql-hive/design-tokens';
import type { SubscriptionProtocol } from '../../transport/types';

/**
 * How a newly inserted object-typed field gets its subselection. `typename`
 * inserts `{ __typename }` (valid immediately); `bare` inserts the field with no
 * subselection, leaving it for the user to fill (schema-invalid until they do,
 * but still parseable so further edits keep working).
 */
export type ObjectFieldInsertionMode = 'typename' | 'bare';

/**
 * How Lab lays out its panes: `panel` has the side panel beside the documents, and `inline` has no
 * panel because the fields are ticked inside the document.
 */
export type LabView = 'panel' | 'inline';

/**
 * What the side panel shows: `schema` goes one type at a time with descriptions, `builder` is the
 * field tree to tick, and `operations` lists the saved operations.
 */
export type LabPanelTab = 'schema' | 'builder' | 'operations';

/** How the open documents are shown: as tabs over the editor, or in a list that a chip opens. */
export type OpenDocumentsMode = 'tabs' | 'list';

/** A Lab theme: Hive, or one of the other themes the design tokens have. */
export type LabTheme = (typeof themes)[number];

/** Light, dark, or whichever the system is set to. */
export type LabAppearance = 'system' | 'light' | 'dark';

/** How Lab looks, when the host lets a person choose. */
export type ThemeSettings = {
  theme: LabTheme;
  appearance: LabAppearance;
};

/** The request options a person keeps for themselves, in Lab settings. */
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
 * reads. Grouping preferences for display is the settings panel's job.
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

  openDocuments: OpenDocumentsMode;
  setOpenDocuments: (mode: OpenDocumentsMode) => void;

  setRequestSettings: (settings: Partial<RequestSettings>) => void;
  setThemeSettings: (settings: Partial<ThemeSettings>) => void;

  /** The view Lab is in. Not kept between visits: a host opens Lab where it chooses. */
  view: LabView;
  setView: (view: LabView) => void;
  /** The side panel's tab. Not kept between visits, like `view`. */
  panelTab: LabPanelTab;
  setPanelTab: (tab: LabPanelTab) => void;
} & RequestSettings &
  ThemeSettings;
