import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { registryTokens, targetSettings } from '../../../fixtures/target-settings';
import { RegistryTokensBlock } from './registry-tokens-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/RegistryTokensBlock';

/** Figma's Legacy registry tokens block, at the width of a target's Access Tokens page. */
export const Playground = createPreview({
  controls: defineControls({
    loading: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <RegistryTokensBlock
          loading={values.loading}
          tokens={registryTokens}
          onRevoke={() => {}}
          labels={targetSettings.tokens}
        />
      </div>
    </div>
  ),
});
