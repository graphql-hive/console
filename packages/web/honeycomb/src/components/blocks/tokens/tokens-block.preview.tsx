import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  organizationTokens,
  projectTokens,
  projectTokensNote,
  tokensBlockLabels,
} from '../../../fixtures/access-tokens';
import { filterRowLabels } from '../../../fixtures/labels';
import { TokensBlock } from './tokens-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/TokensBlock';

export const Playground = createPreview({
  controls: defineControls({
    scope: { type: 'radio', options: ['organization', 'project'], default: 'organization' },
    state: { type: 'radio', options: ['list', 'empty', 'loading', 'error'], default: 'list' },
  }),
  render: ({ scope, state }) => {
    const organization = scope === 'organization';
    const tokens = organization ? organizationTokens : projectTokens;
    return (
      <div className={blockPreviewStyles.page}>
        <div className={blockPreviewStyles.width.full}>
          <TokensBlock
            scope={scope}
            state={state}
            tokens={tokens}
            count={organization ? tokens.length : undefined}
            filter={organization ? { labels: filterRowLabels, filters: [] } : undefined}
            note={organization ? undefined : projectTokensNote}
            onCreate={() => {}}
            onRetry={() => {}}
            labels={tokensBlockLabels[scope]}
          />
        </div>
      </div>
    );
  },
});
