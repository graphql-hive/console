import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { idBlockLabels } from '../../../fixtures/labels';
import { IdBlock } from './id-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/IdBlock';

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['default', 'loading'], default: 'default' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <IdBlock
          state={values.state}
          value="7c1f0c5e-2b6a-4d0e-9a41-3f8e2d5b6a90"
          onCopy={() => {}}
          labels={idBlockLabels}
        />
      </div>
    </div>
  ),
});
