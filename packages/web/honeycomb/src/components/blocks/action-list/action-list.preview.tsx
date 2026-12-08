import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { actionRowsEdge, exportRows, settingRows } from '../../../fixtures/actions';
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
