import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  cdnTokens,
  elsewhereLabelsFor,
  elsewhereTokens,
  organizationTokens,
  projectTokens,
  tokensBlockLabels,
} from '../../../fixtures/access-tokens';
import { TokensBlock } from './tokens-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/TokensBlock';

const own = { organization: organizationTokens, project: projectTokens, target: cdnTokens };
const names = { organization: 'acme', project: 'storefront-api', target: 'production' };

/**
 * `scope` is the page: an organization's or a project's own tokens, or a target's CDN tokens.
 * `elsewhere` draws Figma's Created elsewhere block for that page: what was made elsewhere and
 * can reach it, always in the organization's columns.
 */
export const Playground = createPreview({
  controls: defineControls({
    scope: {
      type: 'radio',
      options: ['organization', 'project', 'target'],
      default: 'organization',
    },
    elsewhere: { type: 'boolean', default: false },
    state: { type: 'radio', options: ['list', 'empty', 'loading', 'error'], default: 'list' },
  }),
  render: ({ scope, elsewhere, state }) => {
    const tokens = elsewhere ? elsewhereTokens[scope] : own[scope];
    return (
      <div className={blockPreviewStyles.page}>
        <div className={blockPreviewStyles.width.full}>
          <TokensBlock
            scope={elsewhere ? 'organization' : scope}
            state={state}
            tokens={tokens}
            count={scope === 'target' && !elsewhere ? undefined : tokens.length}
            onCreate={() => {}}
            onRetry={() => {}}
            labels={elsewhere ? elsewhereLabelsFor(scope, names) : tokensBlockLabels[scope]}
          />
        </div>
      </div>
    );
  },
});
