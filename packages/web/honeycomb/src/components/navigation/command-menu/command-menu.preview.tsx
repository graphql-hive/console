import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '@graphql-hive/honeycomb-primitives';
import { commandMenuLabels } from '../../../fixtures/labels';
import { search, startingPins } from '../../../fixtures/search';
import { SearchTrigger } from '../search-trigger/search-trigger';
import { CommandMenu } from './command-menu';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { commandMenuPreviewStyles } from './command-menu.preview.css';

export const nav: NavPath = 'Navigation/CommandMenu';

type StageProps = { query?: string; loading?: boolean; actions?: boolean; pins?: string[] };

function Stage({
  query: startQuery = '',
  loading = false,
  actions = true,
  pins: startPins = startingPins,
}: StageProps) {
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState(startQuery);
  const [tab, setTab] = useState('all');
  const [pins, setPins] = useState(startPins);
  const [last, setLast] = useState('Nothing chosen yet.');

  return (
    <div className={foundationsStyles.page}>
      <div className={commandMenuPreviewStyles.trigger}>
        <SearchTrigger keys={['⌘', 'K']} onClick={() => setOpen(true)}>
          Search or jump to…
        </SearchTrigger>
      </div>
      <Text tone="tertiary">Last action: {last}</Text>
      <CommandMenu
        labels={commandMenuLabels}
        open={open}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
        tabs={[
          { value: 'all', label: 'All' },
          { value: 'pinned', label: 'Pinned', count: pins.length },
          { value: 'places', label: 'Places' },
        ]}
        tab={tab}
        onTabChange={setTab}
        groups={search('acme', pins, query, tab)}
        loading={loading}
        onSelect={item => setLast(`Opened ${item.title} (${item.type})`)}
        onCopyLink={actions ? item => setLast(`Copied the link to ${item.title}`) : undefined}
        onPinChange={
          actions
            ? (item, pinned) => {
                setPins(now => (pinned ? [...now, item.id] : now.filter(id => id !== item.id)));
                setLast(`${pinned ? 'Pinned' : 'Unpinned'} ${item.title}`);
              }
            : undefined
        }
      />
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    loading: { type: 'boolean', default: false },
    actions: { type: 'boolean', default: true },
  }),
  render: values => <Stage loading={values.loading} actions={values.actions} />,
});

export const Results = createPreview(() => <Stage query="prod" />);

export const NothingFound = createPreview(() => <Stage query="chekout" />);

export const NoPins = createPreview(() => <Stage pins={[]} />);
