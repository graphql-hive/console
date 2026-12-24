import type { ShortcutGroupEntry } from '../components/floating/shortcuts-list/shortcuts-list';

const goTo = (label: string, key: string) => ({ label, keys: ['G', key], sequence: true });

export const shortcutGroups: ShortcutGroupEntry[] = [
  {
    label: 'Go to',
    items: [
      goTo('Overview', 'O'),
      goTo('Schema', 'S'),
      goTo('Checks', 'C'),
      goTo('History', 'H'),
      goTo('Insights', 'I'),
      goTo('Traces', 'T'),
      goTo('Metric Alerts', 'A'),
      goTo('Apps', 'P'),
      goTo('Lab', 'L'),
      goTo('Settings', ','),
    ],
  },
  {
    label: 'Anywhere',
    items: [
      { label: 'Search everything', keys: ['⌘', 'K'] },
      { label: 'Navigator', keys: ['⌘', 'J'] },
      { label: 'Pinned', keys: ['⌘', 'P'] },
      { label: 'Pin this page', keys: ['⌘', '⇧', 'P'] },
      { label: 'Collapse sidebar', keys: ['⌘', '\\'] },
      { label: 'This list', keys: ['?'] },
      { label: 'Close', keys: ['esc'] },
    ],
  },
];
