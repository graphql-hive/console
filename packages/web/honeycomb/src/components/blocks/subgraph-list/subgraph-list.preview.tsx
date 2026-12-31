import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { subgraphRows, subgraphRowsEdge } from '../../../fixtures/schema-fields';
import { SubgraphList } from './subgraph-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/SubgraphList';

const label = 'Subgraphs in production';
const footer = {
  href: '#/acme/storefront-api/production/schema/subgraphs',
  children: 'All 12 subgraphs',
};

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    narrow: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage
        label={label}
        size={values.narrow ? 's' : 'm'}
        variant={values.variant}
        footer={footer}
      >
        <SubgraphList items={subgraphRows} />
      </BlockStage>
    </div>
  ),
});

export const States = createPreview(() => (
  <BlockStates label={label} size="m" states={['loading', 'error']} />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={label} size="m">
        <SubgraphList items={subgraphRowsEdge} />
      </BlockStage>
      <BlockStage label={label}>
        <SubgraphList items={subgraphRowsEdge} />
      </BlockStage>
    </div>
  </div>
));
