import { defaultShortcutsLabels as labels } from './shortcuts.labels';

/**
 * `Mod` is Command on Apple platforms and Control everywhere else, matching
 * CodeMirror's convention so the editor and the rest of the app agree.
 *
 * Deliberately no `Alt`: on macOS, Option rewrites `event.key` (Option-K
 * arrives as `˚`), which makes a combo containing it layout-dependent.
 */
export type ModifierToken = 'Mod' | 'Shift';

/** Modifiers first, the key itself last. */
export type KeyToken = ModifierToken | (string & {});

export type ShortcutDefinition = {
  combo: readonly KeyToken[];
  /** Imperative voice. Shown next to the control it drives, and in a future help panel. */
  label: string;
  /** Section heading for that help panel. */
  group: string;
};

/**
 * Every shortcut the library knows, and the single source of truth for both
 * dispatching and displaying them. A shortcut nobody can discover is not worth
 * having, so the definition that fires it is also the one drawn on screen.
 *
 * Picking a combo means clearing three lists. Browsers reserve Mod+Shift+T
 * (reopens a tab, and Chrome will not let a page have it), N and P (private
 * window), I, J and C (devtools), K (Firefox console), R (reload), and W and Q.
 * CodeMirror claims Mod-f, Mod-g, Mod-z, Mod-d, Mod-Shift-z/g/r/m, Ctrl-Space
 * and Tab. GraphiQL's Mod-Shift-M is worth leaving free so merge can adopt it
 * later.
 */
export const SHORTCUTS = {
  // CodeMirror binds Mod-Enter to a new line, so the document editor binds this ahead of it.
  'document.run': {
    combo: ['Mod', 'Enter'],
    label: labels.runOperation,
    group: labels.documentGroup,
  },
  // The browser's own use of this, a toolbar in full screen, gives way to a page that takes the key.
  'document.find-field': {
    combo: ['Mod', 'Shift', 'F'],
    label: labels.findField,
    group: labels.documentGroup,
  },
  // The browser's Open file gives way to a page that takes the key.
  'lab.open-operation': {
    combo: ['Mod', 'O'],
    label: labels.openOperation,
    group: labels.documentGroup,
  },
  // GraphiQL's combo. Each editor binds it in its own keymap, so it formats the focused one.
  'editor.prettify': {
    combo: ['Mod', 'Shift', 'P'],
    label: labels.prettify,
    group: labels.editorGroup,
  },
  'schema-tree.toggle-field-types': {
    combo: ['Mod', 'Shift', 'L'],
    label: labels.toggleFieldTypes,
    group: labels.schemaTreeGroup,
  },
  // Every mnemonic letter is spoken for: T reopens a tab, O and B are the
  // bookmark managers, I is devtools. X is arbitrary, but it is free.
  'schema-tree.toggle-insertion-mode': {
    combo: ['Mod', 'Shift', 'X'],
    label: labels.toggleInsertionMode,
    group: labels.schemaTreeGroup,
  },
} as const satisfies Record<string, ShortcutDefinition>;

/** `satisfies` above keeps this a union of literals, so a typo is a type error. */
export type ShortcutId = keyof typeof SHORTCUTS;

export const shortcutEntries = () =>
  Object.entries(SHORTCUTS) as [ShortcutId, ShortcutDefinition][];
