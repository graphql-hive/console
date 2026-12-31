import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import {
  targetNote,
  targetRows,
  targetRowsEdge,
  targetRowsNoSchema,
} from '../../../fixtures/targets';
import { TargetList, type TargetListProps } from './target-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/TargetList';

type Size = NonNullable<TargetListProps['size']>;
const sizes: Size[] = ['m', 's'];
const compare = { href: '#/acme/storefront-api/compare', label: 'Compare' };

export const Playground = createPreview({
  controls: defineControls({
    size: { type: 'radio', options: sizes, default: 'm' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    note: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label="Targets" size={values.size} variant={values.variant}>
        <TargetList
          size={values.size}
          items={targetRows}
          note={values.note ? targetNote : undefined}
          link={values.note ? compare : undefined}
        />
      </BlockStage>
    </div>
  ),
});

export const Sizes = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {sizes.map(size => (
        <BlockStage key={size} label="Targets" size={size}>
          <TargetList size={size} items={targetRows} note={targetNote} link={compare} />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Targets"
    size="m"
    states={[{ kind: 'empty', text: 'No targets yet.', action: 'New target' }, 'loading', 'error']}
  >
    <BlockStage label="Targets" size="m">
      <TargetList items={targetRowsNoSchema} />
    </BlockStage>
  </BlockStates>
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {sizes.map(size => (
        <BlockStage key={size} label="Targets" size={size}>
          <TargetList size={size} items={targetRowsEdge} note={targetNote} link={compare} />
        </BlockStage>
      ))}
    </div>
  </div>
));
