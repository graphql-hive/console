import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { hiddenItems, profileSettings } from '../../../fixtures/profile-settings';
import { HiddenItemsBlock } from './hidden-items-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/HiddenItemsBlock';

const text = profileSettings.hidden;

export const Playground = createPreview({
  controls: defineControls({
    /** `loading` is not drawn in Figma. */
    state: { type: 'radio', options: ['list', 'empty', 'loading'], default: 'list' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <HiddenItemsBlock
          state={values.state}
          items={hiddenItems.map(item => ({
            ...item,
            action: { label: text.showAgain, onClick: () => {} },
          }))}
          labels={text}
        />
      </div>
    </div>
  ),
});
