import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  attentionRows,
  attentionRowsLong,
  attentionRowsOverflow,
} from '../../../fixtures/attention';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { AttentionList } from './attention-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/AttentionList';

const label = 'Needs attention';
const hidden = 'Some items are hidden by your permissions.';

export const Playground = createPreview({
  controls: defineControls({
    rows: { type: 'radio', options: ['three', 'overflow'], default: 'three' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    footnote: { type: 'boolean', default: false },
  }),
  render: values => {
    const items = values.rows === 'three' ? attentionRows : attentionRowsOverflow;
    return (
      <div className={blockPreviewStyles.page}>
        <BlockStage label={label} count={items.length} size="m" variant={values.variant}>
          <AttentionList items={items} footnote={values.footnote ? hidden : undefined} />
        </BlockStage>
      </div>
    );
  },
});

export const Rows = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={label} count={3} size="m">
        <AttentionList items={attentionRows} />
      </BlockStage>
      <BlockStage label={label} count={5} size="m">
        <AttentionList items={attentionRowsOverflow} />
      </BlockStage>
      <BlockStage label={label} count={2} size="m">
        <AttentionList items={attentionRows.slice(0, 2)} footnote={hidden} />
      </BlockStage>
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label={label}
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

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={label} count={3} size="m">
        <AttentionList items={attentionRowsLong} />
      </BlockStage>
      <BlockStage label={label} count={3}>
        <AttentionList items={attentionRowsLong} footnote={hidden} />
      </BlockStage>
    </div>
  </div>
));
