import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockMessage } from '../block-message/block-message';
import { Block } from '../block/block';
import { targetNote, targetRows, targetRowsEdge, targetRowsNoSchema } from '../fixtures/targets';
import { TargetList, type TargetListProps } from './target-list';
import { blockPreviewStyles } from '../block/block.preview.css';
import { targetListPreviewStyles } from './target-list.preview.css';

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
      <div className={targetListPreviewStyles.width[values.size]}>
        <Block label="Targets" variant={values.variant}>
          <TargetList
            size={values.size}
            items={targetRows}
            note={values.note ? targetNote : undefined}
            link={values.note ? compare : undefined}
          />
        </Block>
      </div>
    </div>
  ),
});

export const Sizes = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={targetListPreviewStyles.sizes}>
      {sizes.map(size => (
        <div key={size} className={targetListPreviewStyles.width[size]}>
          <Block label="Targets" variant="panel">
            <TargetList size={size} items={targetRows} note={targetNote} link={compare} />
          </Block>
        </div>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={targetListPreviewStyles.sizes}>
      <div className={targetListPreviewStyles.width.m}>
        <Block label="Targets" variant="panel">
          <BlockMessage
            kind="empty"
            icon={false}
            action={{ href: '#/acme/storefront-api/new-target', label: 'New target' }}
          >
            No targets yet.
          </BlockMessage>
        </Block>
      </div>
      <div className={targetListPreviewStyles.width.m}>
        <Block label="Targets" variant="panel" loading skeleton="rows" />
      </div>
      <div className={targetListPreviewStyles.width.m}>
        <Block label="Targets" variant="panel">
          <BlockMessage
            kind="error"
            icon={false}
            action={{ label: 'Retry', onClick: () => undefined }}
          >
            Couldn’t load this block.
          </BlockMessage>
        </Block>
      </div>
      <div className={targetListPreviewStyles.width.m}>
        <Block label="Targets" variant="panel">
          <TargetList items={targetRowsNoSchema} />
        </Block>
      </div>
    </div>
  </div>
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={targetListPreviewStyles.sizes}>
      {sizes.map(size => (
        <div key={size} className={targetListPreviewStyles.width[size]}>
          <Block label="Targets" variant="panel">
            <TargetList size={size} items={targetRowsEdge} note={targetNote} link={compare} />
          </Block>
        </div>
      ))}
    </div>
  </div>
));
