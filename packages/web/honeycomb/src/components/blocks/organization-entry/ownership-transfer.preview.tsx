import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  OwnershipTransferState,
  ownershipTransferStates,
} from '../../../screens/getting-in/getting-in-blocks';
import { gettingInPreviewStyles } from '../../../screens/getting-in/getting-in.preview.css';

export const nav: NavPath = 'Blocks/OwnershipTransfer';

/** Figma's OwnershipTransfer. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ownershipTransferStates, default: 'ask' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.focus}>
      <OwnershipTransferState state={values.state} />
    </div>
  ),
});
