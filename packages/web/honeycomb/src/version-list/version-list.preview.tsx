import type { ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockMessage } from '../block-message/block-message';
import { Block } from '../block/block';
import { versionRows, versionRowsEdge } from '../fixtures/versions';
import { VersionList, type VersionListProps } from './version-list';
import { blockPreviewStyles } from '../block/block.preview.css';
import { versionListPreviewStyles } from './version-list.preview.css';

export const nav: NavPath = 'Blocks/VersionList';

type Size = NonNullable<VersionListProps['size']>;
const sizes: Size[] = ['m', 's'];
const footer = { href: '#/acme/storefront-api/production/history', children: 'All versions' };

function Stage({ size = 's', children }: { size?: Size; children: ReactNode }) {
  return (
    <div className={versionListPreviewStyles.width[size]}>
      <Block label="Schema history" variant="panel">
        {children}
      </Block>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    size: { type: 'radio', options: sizes, default: 'm' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={versionListPreviewStyles.width[values.size]}>
        <Block label="Schema history" variant={values.variant} footer={footer}>
          <VersionList size={values.size} items={versionRows} />
        </Block>
      </div>
    </div>
  ),
});

export const Sizes = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={versionListPreviewStyles.sizes}>
      {sizes.map(size => (
        <Stage key={size} size={size}>
          <VersionList size={size} items={versionRows} />
        </Stage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={versionListPreviewStyles.sizes}>
      <Stage>
        <BlockMessage kind="empty" icon={false}>
          Nothing published to storefront-api / production in the last 7 days.
        </BlockMessage>
      </Stage>
      <Stage>
        <BlockMessage kind="unavailable" action={{ label: 'Swap block', onClick: () => undefined }}>
          The target storefront-api / production was deleted.
        </BlockMessage>
      </Stage>
      <Stage>
        <BlockMessage kind="no-access">
          You don’t have access to storefront-api / production.
        </BlockMessage>
      </Stage>
      <div className={versionListPreviewStyles.width.s}>
        <Block label="Schema history" variant="panel" loading skeleton="rows" />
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
    <div className={versionListPreviewStyles.sizes}>
      {sizes.map(size => (
        <Stage key={size} size={size}>
          <VersionList size={size} items={versionRowsEdge} />
        </Stage>
      ))}
    </div>
  </div>
));
