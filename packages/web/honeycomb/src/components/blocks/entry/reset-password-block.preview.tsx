import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  ResetPasswordState,
  resetPasswordStates,
} from '../../../screens/getting-in/getting-in-blocks';
import { gettingInPreviewStyles } from '../../../screens/getting-in/getting-in.preview.css';

export const nav: NavPath = 'Blocks/ResetPasswordBlock';

/** Figma's Reset password block. Its email sent state is an EntryNoticeBlock. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: resetPasswordStates, default: 'ask' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.entry}>
      <ResetPasswordState state={values.state} />
    </div>
  ),
});
