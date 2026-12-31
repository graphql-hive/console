import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { fieldSummaries, fieldSummaryEdge } from '../../../fixtures/schema-fields';
import { CountSummary } from './count-summary';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/CountSummary';

const kinds = ['unused', 'deprecated'] as const;
const labels = { unused: 'Unused fields', deprecated: 'Deprecated fields' };
const layouts = ['inline', 'stacked'] as const;
const size = { inline: 'm', stacked: 's' } as const;

export const Playground = createPreview({
  controls: defineControls({
    kind: { type: 'radio', options: [...kinds], default: 'unused' },
    layout: { type: 'radio', options: [...layouts], default: 'inline' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
  }),
  render: ({ kind, layout, variant }) => {
    const { sentence, ...summary } = fieldSummaries[kind];
    return (
      <div className={blockPreviewStyles.page}>
        <BlockStage label={labels[kind]} size={size[layout]} variant={variant}>
          <CountSummary layout={layout} {...summary}>
            {sentence}
          </CountSummary>
        </BlockStage>
      </div>
    );
  },
});

export const Layouts = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {layouts.map(layout =>
        kinds.map(kind => {
          const { sentence, ...summary } = fieldSummaries[kind];
          return (
            <BlockStage key={`${layout}-${kind}`} label={labels[kind]} size={size[layout]}>
              <CountSummary layout={layout} {...summary}>
                {sentence}
              </CountSummary>
            </BlockStage>
          );
        }),
      )}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Unused fields"
    size="m"
    skeleton="stat"
    states={[
      { kind: 'empty', text: 'Every field was queried in this window.' },
      { kind: 'empty', text: 'No deprecated field gets traffic.' },
      {
        kind: 'empty',
        text: 'This target reports no usage yet, so Hive can’t tell which fields are used.',
        action: 'Usage reporting',
      },
      'loading',
      'error',
    ]}
  />
));

export const EdgeContent = createPreview(() => {
  const { sentence, ...summary } = fieldSummaryEdge;
  return (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.stack}>
        {layouts.map(layout => (
          <BlockStage key={layout} label="Unused fields" size={size[layout]}>
            <CountSummary layout={layout} {...summary}>
              {sentence}
            </CountSummary>
          </BlockStage>
        ))}
        <BlockStage label="Unused fields" size="m">
          <CountSummary count="0">fields are unused.</CountSummary>
        </BlockStage>
      </div>
    </div>
  );
});
