import { useState } from 'react';
import { Dialog } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { scope } from '../../../theme/scope';
import type { PreflightApprovalLabels } from './preflight-approval.labels';
import { preflightApprovalStyles as styles } from './preflight-approval.css';

export type PreflightApprovalProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<PreflightApprovalLabels>;
};

/**
 * The review a host can require before a shared preflight script runs in a person's browser: the
 * script's text, and a choice between approving it and keeping it off. It is asked the first time
 * the script would run and again whenever its text has changed. On when the host's
 * `data.preflight.requireApproval` is.
 */
export const PreflightApproval = ({ labels: own }: PreflightApprovalProps = {}) => {
  const labels = useLabels('preflightApproval', own);
  const { preflightApproval: request, answerPreflightApproval: answer } = useAppPick(
    'preflightApproval',
    'answerPreflightApproval',
  );
  // Held so the dialog keeps its words while it closes.
  const [shown, setShown] = useState(request);
  if (request && request !== shown) setShown(request);

  return (
    <Dialog
      alert
      size="lg"
      open={request !== undefined}
      onOpenChange={open => {
        if (!open) answer(false);
      }}
      title={labels.title}
      content={
        // Focusable so the whole script can be scrolled with the keyboard.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <pre {...scope} aria-label={labels.source} tabIndex={0} className={styles.source}>
          {shown?.script}
        </pre>
      }
      actions={[
        { label: labels.keepOff, variant: 'secondary', onClick: () => answer(false) },
        { label: labels.approve, onClick: () => answer(true) },
      ]}
    >
      {shown?.changed ? labels.changed : labels.shared} {labels.body}
    </Dialog>
  );
};
