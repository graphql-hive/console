import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { supergraphAfter, supergraphBefore, upgradeReport } from '../../../fixtures/upgrade-report';
import { SchemaDiff, type SchemaDiffView } from './schema-diff';

export const nav: NavPath = 'Data/SchemaDiff';

const text = upgradeReport.diff;

function Diff({ download, same }: { download: boolean; same: boolean }): ReactElement {
  const [view, setView] = useState<SchemaDiffView>('diff');
  return (
    <div style={{ width: 847 }}>
      <SchemaDiff
        before={supergraphBefore}
        after={same ? supergraphBefore : supergraphAfter}
        view={view}
        onViewChange={setView}
        title={text.title.version}
        summary={text.summary}
        download={download ? { label: text.download, onClick: () => {} } : undefined}
        height={300}
        labels={text.labels}
      />
    </div>
  );
}

/** Figma's SchemaDiff: the file bar over Apiary's `SdlDiff`. */
export const Playground = createPreview({
  controls: defineControls({
    download: { type: 'boolean', default: true },
    same: { type: 'boolean', default: false },
  }),
  render: values => <Diff {...values} />,
});
