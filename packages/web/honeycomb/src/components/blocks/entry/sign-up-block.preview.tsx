import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { SignUpState, signUpStates } from '../../../screens/getting-in/getting-in-blocks';
import { gettingInPreviewStyles } from '../../../screens/getting-in/getting-in.preview.css';

export const nav: NavPath = 'Blocks/SignUpBlock';

/** Figma's Sign up block. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: signUpStates, default: 'default' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.entry}>
      <SignUpState state={values.state} />
    </div>
  ),
});
