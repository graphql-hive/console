import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { providerSignIn, verifyEmail } from '../../../fixtures/getting-in';
import {
  NoticeState,
  providerSignInStates,
  SingleSignOnState,
  verifyEmailStates,
} from '../../../screens/getting-in/getting-in-blocks';
import { gettingInPreviewStyles } from '../../../screens/getting-in/getting-in.preview.css';

export const nav: NavPath = 'Blocks/EntryNoticeBlock';

/** Figma's Provider sign-in block. */
export const ProviderSignIn = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: providerSignInStates, default: 'starting' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.entry}>
      <NoticeState notices={providerSignIn} state={values.state} />
    </div>
  ),
});

/** Figma's Verify email block. */
export const VerifyEmail = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: verifyEmailStates, default: 'waiting' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.entry}>
      <NoticeState notices={verifyEmail} state={values.state} />
    </div>
  ),
});

/** Figma's Single sign-on block. */
export const SingleSignOn = createPreview({
  render: () => (
    <div className={gettingInPreviewStyles.column.entry}>
      <SingleSignOnState />
    </div>
  ),
});
