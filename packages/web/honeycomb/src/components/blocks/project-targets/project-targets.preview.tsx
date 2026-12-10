import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  projectOverview,
  projectTargets,
  projectTargetsLabels,
  projectTargetsMany,
  projectTargetsMonolith,
  projectTargetsNew,
  projectTargetsSort,
} from '../../../fixtures/project-overview';
import { ProjectTargets } from './project-targets';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/ProjectTargets';

const states = [
  'default',
  'many',
  'monolith',
  'no schema',
  'nothing matches',
  'loading',
  'couldn’t load',
] as const;

type State = (typeof states)[number];

const rows = {
  default: projectTargets,
  many: projectTargetsMany,
  monolith: projectTargetsMonolith,
  'no schema': projectTargetsNew,
  'nothing matches': [],
  loading: [],
  'couldn’t load': [],
};

function Targets({
  state,
  view: startView,
}: {
  state: State;
  view: 'list' | 'grid';
}): ReactElement {
  const [view, setView] = useState(startView);
  const [search, setSearch] = useState(state === 'nothing matches' ? 'prevew' : '');
  const [sort, setSort] = useState('published');
  const many = state === 'many';

  return (
    <ProjectTargets
      view={view}
      onViewChange={setView}
      state={state === 'loading' ? 'loading' : state === 'couldn’t load' ? 'error' : 'populated'}
      targets={many ? projectTargetsMany.slice(0, 12) : rows[state]}
      showUnits={state !== 'monolith'}
      search={search}
      onSearchChange={setSearch}
      sort={sort}
      onSortChange={setSort}
      sortOptions={projectTargetsSort}
      sortedBy={{ column: 'published', direction: 'desc' }}
      count={many ? projectOverview.showing(12, projectTargetsMany.length) : undefined}
      onLoadMore={many ? () => {} : undefined}
      onRetry={() => {}}
      labels={projectTargetsLabels.subgraphs}
    />
  );
}

/**
 * Figma's Targets list. The host searches, sorts and pages, so here the search field and Sort only
 * hold their value; the Overview screen wires them up.
 */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    view: { type: 'radio', options: ['list', 'grid'], default: 'list' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Targets key={`${values.state} ${values.view}`} {...values} />
    </div>
  ),
});
