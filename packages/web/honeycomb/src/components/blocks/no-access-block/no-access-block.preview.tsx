import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { noAccessBlockLabels } from '../../../fixtures/labels';
import { NoAccessBlock } from './no-access-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/NoAccessBlock';

/** Figma's No access block, with the wording of the two Subscription pages. */
export const Playground = createPreview({
  controls: defineControls({
    permission: {
      type: 'radio',
      options: ['viewBilling', 'updateBilling'],
      default: 'viewBilling',
    },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'tray' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.m}>
        <NoAccessBlock labels={noAccessBlockLabels[values.permission]} variant={values.variant} />
      </div>
    </div>
  ),
});
