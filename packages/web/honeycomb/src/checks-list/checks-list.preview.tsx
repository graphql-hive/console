import type { ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockMessage } from '../block-message/block-message';
import { Block } from '../block/block';
import { checkRows, checkRowsEdge } from '../fixtures/checks';
import { ChecksList } from './checks-list';
import { blockPreviewStyles } from '../block/block.preview.css';
import { checksListPreviewStyles } from './checks-list.preview.css';

export const nav: NavPath = 'Blocks/ChecksList';

const footer = { href: '#/acme/storefront-api/staging/checks', children: 'All checks' };

function Stage({ narrow, children }: { narrow?: boolean; children: ReactNode }) {
  return (
    <div className={narrow ? checksListPreviewStyles.narrow : checksListPreviewStyles.width}>
      <Block label="Schema checks" variant="panel">
        {children}
      </Block>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    narrow: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div
        className={values.narrow ? checksListPreviewStyles.narrow : checksListPreviewStyles.width}
      >
        <Block label="Schema checks" variant={values.variant} footer={footer}>
          <ChecksList items={checkRows} />
        </Block>
      </div>
    </div>
  ),
});

export const States = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={checksListPreviewStyles.states}>
      <Stage>
        <BlockMessage kind="empty" icon={false}>
          No schema checks on storefront-api / staging in the last 7 days.
        </BlockMessage>
      </Stage>
      <Stage>
        <BlockMessage kind="unavailable" action={{ label: 'Swap block', onClick: () => undefined }}>
          The target storefront-api / staging was deleted.
        </BlockMessage>
      </Stage>
      <Stage>
        <BlockMessage kind="no-access">
          You don’t have access to storefront-api / staging.
        </BlockMessage>
      </Stage>
      <div className={checksListPreviewStyles.width}>
        <Block label="Schema checks" variant="panel" loading skeleton="rows" />
      </div>
      <Stage>
        <BlockMessage
          kind="error"
          icon={false}
          action={{ label: 'Retry', onClick: () => undefined }}
        >
          Couldn’t load this block.
        </BlockMessage>
      </Stage>
    </div>
  </div>
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={checksListPreviewStyles.states}>
      <Stage>
        <ChecksList items={checkRowsEdge} />
      </Stage>
      <Stage narrow>
        <ChecksList items={checkRowsEdge} />
      </Stage>
    </div>
  </div>
));
