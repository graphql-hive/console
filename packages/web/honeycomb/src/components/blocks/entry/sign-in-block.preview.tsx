import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { SignInState, signInStates } from '../../../screens/getting-in/getting-in-blocks';
import { gettingInPreviewStyles } from '../../../screens/getting-in/getting-in.preview.css';

export const nav: NavPath = 'Blocks/SignInBlock';

/** Figma's Sign in block. A refused sign-in is a toast: see the Sign in screen. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: signInStates, default: 'default' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.entry}>
      <SignInState state={values.state} />
    </div>
  ),
});
