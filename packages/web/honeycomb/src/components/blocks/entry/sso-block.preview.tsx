import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { SsoState, ssoStates } from '../../../screens/getting-in/getting-in-blocks';
import { gettingInPreviewStyles } from '../../../screens/getting-in/getting-in.preview.css';

export const nav: NavPath = 'Blocks/SsoBlock';

/** Figma's SSO block. Its help open state is the tip on the info icon: hover or focus it. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ssoStates, default: 'default' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.entry}>
      <SsoState state={values.state} />
    </div>
  ),
});
