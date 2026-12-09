import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { whichTokenLabels, whichTokenRows } from '../../../fixtures/access-tokens';
import { WhichTokenBlock } from './which-token-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/WhichTokenBlock';

export const Playground = createPreview({
  controls: defineControls({
    scope: { type: 'radio', options: ['organization', 'project'], default: 'organization' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <WhichTokenBlock rows={whichTokenRows[values.scope]} labels={whichTokenLabels} />
      </div>
    </div>
  ),
});
