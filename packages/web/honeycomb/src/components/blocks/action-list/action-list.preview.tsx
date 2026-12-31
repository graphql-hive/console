import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { actionRowsEdge, exportRows, settingRows } from '../../../fixtures/actions';
import {
  attentionRows,
  attentionRowsLong,
  attentionRowsOverflow,
} from '../../../fixtures/attention';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { ActionList } from './action-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/ActionList';

const sets = { Exports: exportRows, 'Organization settings': settingRows } as const;
type SetName = keyof typeof sets;
const names = Object.keys(sets) as SetName[];

export const Playground = createPreview({
  controls: defineControls({
    block: { type: 'radio', options: names, default: 'Exports' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    wide: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label={values.block} size={values.wide ? 'm' : 's'} variant={values.variant}>
        <ActionList items={sets[values.block].populated!} />
      </BlockStage>
    </div>
  ),
});

function Sets({ name }: { name: SetName }) {
  return (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.wrap}>
        {Object.entries(sets[name]).map(([state, items]) => (
          <BlockStage key={state} label={`${name} · ${state}`}>
            <ActionList items={items} />
          </BlockStage>
        ))}
      </div>
    </div>
  );
}

export const Exports = createPreview(() => <Sets name="Exports" />);

export const OrganizationSettings = createPreview(() => <Sets name="Organization settings" />);

export const States = createPreview(() => (
  <BlockStates
    label="Exports"
    layout="wrap"
    states={[
      {
        kind: 'no-access',
        text: 'You don’t have permission to export the audit log or see invoices.',
      },
      { kind: 'no-access', text: 'You don’t have permission to see organization settings.' },
      'loading',
      'error',
    ]}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      <BlockStage label="Organization settings">
        <ActionList items={actionRowsEdge} />
      </BlockStage>
      <BlockStage label="Organization settings" size="m">
        <ActionList items={actionRowsEdge} />
      </BlockStage>
    </div>
  </div>
));

const attentionLabel = 'Needs attention';
const hidden = 'Some items are hidden by your permissions.';

export const NeedsAttention = createPreview({
  controls: defineControls({
    rows: { type: 'radio', options: ['three', 'overflow'], default: 'three' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    footnote: { type: 'boolean', default: false },
  }),
  render: values => {
    const items = values.rows === 'three' ? attentionRows : attentionRowsOverflow;
    return (
      <div className={blockPreviewStyles.page}>
        <BlockStage label={attentionLabel} count={items.length} size="m" variant={values.variant}>
          <ActionList items={items} footnote={values.footnote ? hidden : undefined} />
        </BlockStage>
      </div>
    );
  },
});

export const NeedsAttentionRows = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={attentionLabel} count={3} size="m">
        <ActionList items={attentionRows} />
      </BlockStage>
      <BlockStage label={attentionLabel} count={5} size="m">
        <ActionList items={attentionRowsOverflow} />
      </BlockStage>
      <BlockStage label={attentionLabel} count={2} size="m">
        <ActionList items={attentionRows.slice(0, 2)} footnote={hidden} />
      </BlockStage>
    </div>
  </div>
));

export const NeedsAttentionStates = createPreview(() => (
  <BlockStates
    label={attentionLabel}
    size="m"
    states={[
      {
        kind: 'empty',
        icon: true,
        text: 'Nothing needs you. Failing checks, firing alerts and expiring tokens show up here.',
      },
      'loading',
      'error',
    ]}
  />
));

export const NeedsAttentionEdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={attentionLabel} count={3} size="m">
        <ActionList items={attentionRowsLong} />
      </BlockStage>
      <BlockStage label={attentionLabel} count={3}>
        <ActionList items={attentionRowsLong} footnote={hidden} />
      </BlockStage>
    </div>
  </div>
));
