import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { operationBodies } from '../../../fixtures/insights';
import { operationBlockLabels } from '../../../fixtures/labels';
import type { BlockVariant } from '../block/block';
import { OperationBlock, type OperationBlockProps } from './operation-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/OperationBlock';

// Holds the card style, as the app would.
function Held({
  state,
  kind,
}: Pick<OperationBlockProps, 'state'> & { kind: keyof typeof operationBodies }): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('tray');
  const body = operationBodies[kind];
  return (
    <OperationBlock
      state={state}
      body={body}
      meta={`${kind} · ${body.split('\n').length} lines`}
      labels={operationBlockLabels()}
      variant={style}
      onVariantChange={setStyle}
      onRetry={() => {}}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'error', 'no-access'],
      default: 'populated',
    },
    kind: { type: 'radio', options: ['query', 'mutation', 'subscription'], default: 'query' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.m}>
        <Held state={values.state} kind={values.kind} />
      </div>
    </div>
  ),
});
