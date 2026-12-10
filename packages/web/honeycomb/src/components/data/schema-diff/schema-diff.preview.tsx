import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { proposalEditor, proposalSdl } from '../../../fixtures/proposals';
import { supergraphAfter, supergraphBefore, upgradeReport } from '../../../fixtures/upgrade-report';
import { SchemaDiff, type SchemaDiffView } from './schema-diff';
import { SchemaEditor, type SchemaEditorView } from './schema-editor';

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

const editorViews = ['edit', 'changes'] as const;

function Editing({
  view,
  readOnly,
  loading,
}: {
  view: SchemaEditorView;
  readOnly: boolean;
  loading: boolean;
}): ReactElement {
  const [value, setValue] = useState(proposalSdl.subgraph.after);
  return (
    <div style={{ width: 768 }}>
      <SchemaEditor
        before={proposalSdl.subgraph.before}
        value={value}
        onValueChange={setValue}
        view={view}
        title={proposalEditor.editorTitle.subgraph('users')}
        summary="4 added, 1 removed"
        action={{ label: proposalEditor.prettify, onClick: () => {} }}
        readOnly={readOnly}
        loading={loading}
        height={300}
        labels={proposalEditor.editor}
      />
    </div>
  );
}

/** The same frame over Apiary's `SdlEditor`, for writing a proposal. The summary is held still here. */
export const Editor = createPreview({
  controls: defineControls({
    view: { type: 'radio', options: editorViews, default: 'edit' },
    readOnly: { type: 'boolean', default: false },
    loading: { type: 'boolean', default: false },
  }),
  render: values => <Editing {...values} />,
});
