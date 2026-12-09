import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { settingsActionBlocks } from '../../../fixtures/settings';
import { SettingsActionBlock } from './settings-action-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/SettingsActionBlock';

const shown = Object.keys(settingsActionBlocks) as (keyof typeof settingsActionBlocks)[];

/** Each state of Figma's three blocks: only the wording and the buttons change. */
export const Playground = createPreview({
  controls: defineControls({
    shown: { type: 'select', options: shown, default: 'transfer · default' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <SettingsActionBlock {...settingsActionBlocks[values.shown]} />
      </div>
    </div>
  ),
});
