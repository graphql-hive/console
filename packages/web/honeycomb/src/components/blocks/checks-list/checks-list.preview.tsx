import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { checkRows, checkRowsEdge } from '../../../fixtures/checks';
import { ChecksList } from './checks-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/ChecksList';

const label = 'Schema checks';
const footer = { href: '#/acme/storefront-api/staging/checks', children: 'All checks' };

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
        <ChecksList items={checkRows} />
      </BlockStage>
    </div>
  ),
});

export const States = createPreview(() => (
  <BlockStates
    label={label}
    size="m"
    states={[
      { kind: 'empty', text: 'No schema checks on storefront-api / staging in the last 7 days.' },
      {
        kind: 'unavailable',
        text: 'The target storefront-api / staging was deleted.',
        action: 'Swap block',
      },
      { kind: 'no-access', text: 'You don’t have access to storefront-api / staging.' },
      'loading',
      'error',
    ]}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={label} size="m">
        <ChecksList items={checkRowsEdge} />
      </BlockStage>
      <BlockStage label={label}>
        <ChecksList items={checkRowsEdge} />
      </BlockStage>
    </div>
  </div>
));
