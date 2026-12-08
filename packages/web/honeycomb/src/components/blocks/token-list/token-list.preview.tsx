import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { expiringTokens, expiringTokensEdge } from '../../../fixtures/tokens';
import { TokenList } from './token-list';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/TokenList';

const label = 'Access tokens expiring';
const footer = { href: '#/acme/settings/access-tokens', children: 'All access tokens' };

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'panel' },
    wide: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage
        label={label}
        size={values.wide ? 'm' : 's'}
        variant={values.variant}
        footer={footer}
      >
        <TokenList items={expiringTokens} />
      </BlockStage>
    </div>
  ),
});

export const States = createPreview(() => (
  <BlockStates
    label={label}
    layout="wrap"
    states={[
      { kind: 'empty', text: 'No tokens expire in the next 30 days.' },
      { kind: 'no-access', text: 'You don’t have permission to manage access tokens.' },
      'loading',
      'error',
    ]}
  />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.wrap}>
      <BlockStage label={label}>
        <TokenList items={expiringTokensEdge} />
      </BlockStage>
      <BlockStage label={label} size="m">
        <TokenList items={expiringTokensEdge} />
      </BlockStage>
    </div>
  </div>
));
