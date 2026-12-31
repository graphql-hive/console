import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { versionRows, versionRowsEdge } from '../../../fixtures/versions';
import { VersionList, type VersionListProps } from './version-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/VersionList';

type Size = NonNullable<VersionListProps['size']>;
const sizes: Size[] = ['m', 's'];
const label = 'Schema history';
const footer = { href: '#/acme/storefront-api/production/history', children: 'All versions' };

export const Playground = createPreview({
  controls: defineControls({
    size: { type: 'radio', options: sizes, default: 'm' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label={label} size={values.size} variant={values.variant} footer={footer}>
        <VersionList size={values.size} items={versionRows} />
      </BlockStage>
    </div>
  ),
});

export const Sizes = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {sizes.map(size => (
        <BlockStage key={size} label={label} size={size}>
          <VersionList size={size} items={versionRows} />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label={label}
    states={[
      {
        kind: 'empty',
        text: 'Nothing published to storefront-api / production in the last 7 days.',
      },
      {
        kind: 'unavailable',
        text: 'The target storefront-api / production was deleted.',
        action: 'Swap block',
      },
      { kind: 'no-access', text: 'You don’t have access to storefront-api / production.' },
      'loading',
      'error',
    ]}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {sizes.map(size => (
        <BlockStage key={size} label={label} size={size}>
          <VersionList size={size} items={versionRowsEdge} />
        </BlockStage>
      ))}
    </div>
  </div>
));
