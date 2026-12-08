import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { shortcutsListLabels } from '../../../fixtures/labels';
import { shortcutGroups } from '../../../fixtures/shortcuts';
import { ShortcutsList, type ShortcutGroupEntry } from './shortcuts-list';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Floating/ShortcutsList';

function Stage({ groups }: { groups: readonly ShortcutGroupEntry[] }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={foundationsStyles.page}>
      <Button variant="secondary" shortcut={['?']} onClick={() => setOpen(true)}>
        Keyboard shortcuts
      </Button>
      <ShortcutsList
        labels={shortcutsListLabels}
        open={open}
        onOpenChange={setOpen}
        groups={groups}
        keys={['?']}
      />
    </div>
  );
}

export const Playground = createPreview(() => <Stage groups={shortcutGroups} />);

export const OneGroup = createPreview(() => <Stage groups={shortcutGroups.slice(1)} />);

export const ManyGroups = createPreview(() => (
  <Stage
    groups={[
      ...shortcutGroups,
      {
        label: 'In a table',
        items: [
          { label: 'Select the row', keys: ['X'] },
          {
            label: 'Open the row in a new tab without leaving the page you are on',
            keys: ['⌘', '⇧', 'Enter'],
          },
          { label: 'Next page', keys: ['J'] },
          { label: 'Previous page', keys: ['K'] },
        ],
      },
      {
        label: 'In the Lab',
        items: [
          { label: 'Run the operation', keys: ['⌘', 'Enter'] },
          { label: 'Prettify', keys: ['⌘', '⇧', 'F'] },
          { label: 'New tab', keys: ['⌥', 'T'] },
          { label: 'Close tab', keys: ['⌥', 'W'] },
          { label: 'Copy as cURL', keys: ['⌘', '⇧', 'C'] },
          { label: 'Open history', keys: ['G', 'Y'], sequence: true },
        ],
      },
    ]}
  />
));
