import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { formatCount } from '../../../fixtures/operations';
import {
  schemaKindGroups,
  schemaKindWord,
  schemaSortOptions,
  schemaTypes,
  typeIndexLabels,
  type SchemaType,
} from '../../../fixtures/schema';
import { TypeIndex, type TypeIndexEntry, type TypeIndexView } from './type-index';
import { typeIndexPreviewStyles as styles } from './type-index.preview.css';

export const nav: NavPath = 'Blocks/TypeIndex';

const states = ['default', 'filtered', 'no usage', 'loading', 'couldn’t load'] as const;

type Values = { state: (typeof states)[number]; view: TypeIndexView };

function Index({ state, view: startView }: Values) {
  const [view, setView] = useState(startView);
  const [sort, setSort] = useState(state === 'no usage' ? 'alphabetical' : 'highest');
  const [collapsed, setCollapsed] = useState(['interface', 'input', 'enum', 'union', 'scalar']);
  const [current, setCurrent] = useState('User');

  const entry = (type: SchemaType): TypeIndexEntry => ({
    name: type.name,
    kind: schemaKindWord[type.kind],
    current: type.name === current,
    href: `#${type.name}`,
    onClick: event => {
      event.preventDefault();
      setCurrent(type.name);
    },
    ...(state === 'no usage'
      ? {}
      : state === 'filtered'
        ? { value: `2 of ${Math.max(2, type.fields)}`, share: 2 / Math.max(2, type.fields) }
        : { value: formatCount(type.requests), share: type.requests / 1_850_000 }),
  });
  const types = [...(state === 'filtered' ? schemaTypes.slice(1, 6) : schemaTypes)].sort((a, b) =>
    sort === 'alphabetical' ? a.name.localeCompare(b.name) : b.requests - a.requests,
  );

  return (
    <div className={styles.rail}>
      <TypeIndex
        labels={typeIndexLabels}
        count={state === 'filtered' ? undefined : '284 types'}
        summary={state === 'filtered' ? '5 types with unused fields' : undefined}
        sort={{ value: sort, onValueChange: setSort, options: schemaSortOptions }}
        view={view}
        onViewChange={setView}
        items={types.map(entry)}
        groups={schemaKindGroups.map(group => ({
          ...group,
          items: types.filter(type => type.kind === group.id).map(entry),
        }))}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        loading={state === 'loading'}
        error={
          state === 'couldn’t load'
            ? {
                title: 'Couldn’t load the types',
                description:
                  'This error was reported automatically to our technical support team. Error ID: 3f9c21ab',
                action: { label: 'Retry', onClick: () => undefined },
              }
            : undefined
        }
      />
    </div>
  );
}

/**
 * Figma's TypeIndex at the rail's 272px, in a box as tall as a short window so the collapsed
 * groups can be seen staying under the list. `filtered` is the rail under a Status filter, and
 * `no usage` is a target nothing has reported to: no numbers, no bars, alphabetical.
 */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    view: { type: 'radio', options: ['list', 'grouped'], default: 'list' },
  }),
  render: values => <Index key={`${values.state} ${values.view}`} {...values} />,
});
