import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  history,
  historyRows,
  version,
  versionsBlockLabels,
  versionScenes,
  versionSubgraphLists,
} from '../../../fixtures/history';
import { CheckedBefore } from './checked-before';
import { FileChanges } from './file-changes';
import { SubgraphPicker } from './subgraph-picker';
import { VersionSubgraphs } from './version-subgraphs';
import { VersionsBlock } from './versions-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/History';

const versionStates = ['list', 'nothing matches', 'loading', 'error'] as const;

/** Figma's Versions block. Its Filter row is the screen's to pass, so it is left out here. */
export const Versions = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: versionStates, default: 'list' },
  }),
  render: ({ state }) => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <VersionsBlock
          state={state === 'nothing matches' ? 'list' : state}
          versions={
            state === 'nothing matches' ? [] : historyRows.map(row => ({ ...row, href: '#' }))
          }
          showing={history.showing.latest(historyRows.length)}
          onLoadMore={() => {}}
          empty={{
            message: history.nothingMatches.message,
            action: { label: history.nothingMatches.action, onClick: () => {} },
          }}
          onRetry={() => {}}
          labels={versionsBlockLabels}
        />
      </div>
    </div>
  ),
});

const subgraphScenes = ['live', 'subgraph removed', 'promoted', 'no schema changes'] as const;

/** Figma's Subgraphs block on a version, at the width it has beside the aside. */
export const Subgraphs = createPreview({
  controls: defineControls({
    version: { type: 'radio', options: subgraphScenes, default: 'live' },
    state: { type: 'radio', options: ['default', 'loading'], default: 'default' },
  }),
  render: values => {
    const scene = versionScenes[values.version];
    return (
      <div className={blockPreviewStyles.page}>
        <div className={blockPreviewStyles.width.l}>
          <VersionSubgraphs
            state={values.state}
            subgraphs={scene.subgraphs}
            note={scene.subgraphsNote}
            labels={version.subgraphs}
          />
        </div>
      </div>
    );
  },
});

function HeldPicker({ open }: { open: boolean }): ReactElement {
  const lists = versionSubgraphLists(versionScenes.live);
  const [value, setValue] = useState(open ? 'catalog' : 'users');
  const [query, setQuery] = useState('');
  const [unchangedOpen, setUnchangedOpen] = useState(open);
  const matches = <T extends { name: string }>(entries: readonly T[]) =>
    entries.filter(entry => entry.name.includes(query.trim().toLowerCase()));
  return (
    <SubgraphPicker
      count={lists.changed.length + lists.unchanged.length}
      subgraphs={matches(lists.changed)}
      unchanged={{
        label: version.picker.unchanged(lists.unchanged.length),
        subgraphs: matches(lists.unchanged),
        open: unchangedOpen || query.trim() !== '',
        onOpenChange: setUnchangedOpen,
      }}
      value={value}
      onValueChange={setValue}
      search={{ value: query, onValueChange: setQuery }}
      labels={version.picker}
    />
  );
}

/** The trays beside a version: the subgraph picker, Changes in this file and Checked before. */
export const Aside = createPreview({
  controls: defineControls({
    unchanged: { type: 'radio', options: ['closed', 'open'], default: 'closed' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.wrap}>
        <div className={blockPreviewStyles.width.s}>
          <HeldPicker key={values.unchanged} open={values.unchanged === 'open'} />
        </div>
        <div className={blockPreviewStyles.width.s}>
          <FileChanges changes={versionScenes.live.fileChanges} labels={version.fileChanges} />
        </div>
        <div className={blockPreviewStyles.width.s}>
          <CheckedBefore
            label={version.checked}
            link={{ children: versionScenes.live.check.link, href: '#' }}
          >
            {versionScenes.live.check.text}
          </CheckedBefore>
        </div>
      </div>
    </div>
  ),
});
