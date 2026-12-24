import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { githubChecks } from '../../../fixtures/project-settings';
import { GitHubChecksBlock } from './github-checks-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/GitHubChecksBlock';

const states = ['connected', 'on', 'not-connected', 'view-only', 'loading'] as const;

/** Each state of Figma's GitHub checks block. `on` is what is left once the name is in use. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'connected' },
    busy: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <GitHubChecksBlock
          state={values.state}
          busy={values.busy}
          names={githubChecks.names}
          onUse={() => {}}
          link={{ label: githubChecks.link, href: '#organization-settings' }}
          labels={githubChecks.labels}
        />
      </div>
    </div>
  ),
});
