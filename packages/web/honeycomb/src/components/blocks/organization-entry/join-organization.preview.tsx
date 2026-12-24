import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  JoinOrganizationState,
  joinOrganizationStates,
} from '../../../screens/getting-in/getting-in-blocks';
import { gettingInPreviewStyles } from '../../../screens/getting-in/getting-in.preview.css';

export const nav: NavPath = 'Blocks/JoinOrganization';

/** Figma's JoinOrganization. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: joinOrganizationStates, default: 'valid' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.focus}>
      <JoinOrganizationState state={values.state} />
    </div>
  ),
});
