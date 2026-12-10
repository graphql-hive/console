import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { proposalEditor, proposalSdl } from '../../../fixtures/proposals';
import { check, checkPolicyMessages, checkScenes, checkSdl } from '../../../fixtures/schema-checks';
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

const policyMessages = checkPolicyMessages(checkScenes.failed, checkSdl.subgraph.after);

/** Figma's `policy` view: one schema with the policy messages under the lines they are about. */
export const Policy = createPreview({
  render: () => (
    <div style={{ width: 967 }}>
      <SchemaDiff
        after={checkSdl.subgraph.after}
        view="full"
        onViewChange={() => {}}
        title="users@e7b40d2"
        summary={check.diff.policy(policyMessages.length)}
        messages={policyMessages}
        download={{ label: check.diff.download, onClick: () => {} }}
        height={420}
        labels={check.diff.labels}
      />
    </div>
  ),
});

/** Figma's `order-only` view: the same definitions in another order, so nothing is marked. */
export const OrderOnly = createPreview({
  render: () => (
    <div style={{ width: 967 }}>
      <SchemaDiff
        before={checkSdl.subgraph.before}
        after={checkSdl.subgraph.after}
        view="diff"
        onViewChange={() => {}}
        title="users@8f3a2c1 → users@e7b40d2"
        summary="same definitions, different order"
        notice="Both schemas have the same definitions. Only their order or formatting differs."
        download={{ label: check.diff.download, onClick: () => {} }}
        height={320}
        labels={check.diff.labels}
      />
    </div>
  ),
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
