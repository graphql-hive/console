import type { ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockMessage } from '../block-message/block-message';
import { Block } from '../block/block';
import { attentionRows, attentionRowsLong, attentionRowsOverflow } from '../fixtures/attention';
import { AttentionList } from './attention-list';
import { blockPreviewStyles } from '../block/block.preview.css';
import { attentionListPreviewStyles } from './attention-list.preview.css';

export const nav: NavPath = 'Blocks/AttentionList';

const hidden = 'Some items are hidden by your permissions.';

function Stage({
  count,
  narrow,
  children,
}: {
  count?: number;
  narrow?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={narrow ? attentionListPreviewStyles.narrow : attentionListPreviewStyles.width}>
      <Block label="Needs attention" count={count} variant="panel">
        {children}
      </Block>
    </div>
  );
}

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
        <div className={attentionListPreviewStyles.width}>
          <Block label="Needs attention" count={items.length} variant={values.variant}>
            <AttentionList items={items} footnote={values.footnote ? hidden : undefined} />
          </Block>
        </div>
      </div>
    );
  },
});

export const Rows = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={attentionListPreviewStyles.states}>
      <Stage count={3}>
        <AttentionList items={attentionRows} />
      </Stage>
      <Stage count={5}>
        <AttentionList items={attentionRowsOverflow} />
      </Stage>
      <Stage count={2}>
        <AttentionList items={attentionRows.slice(0, 2)} footnote={hidden} />
      </Stage>
    </div>
  </div>
));

export const States = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={attentionListPreviewStyles.states}>
      <Stage>
        <BlockMessage kind="empty" icon>
          Nothing needs you. Failing checks, firing alerts and expiring tokens show up here.
        </BlockMessage>
      </Stage>
      <div className={attentionListPreviewStyles.width}>
        <Block label="Needs attention" variant="panel" loading skeleton="rows" />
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
    <div className={attentionListPreviewStyles.states}>
      <Stage count={3}>
        <AttentionList items={attentionRowsLong} />
      </Stage>
      <Stage count={3} narrow>
        <AttentionList items={attentionRowsLong} footnote={hidden} />
      </Stage>
    </div>
  </div>
));
