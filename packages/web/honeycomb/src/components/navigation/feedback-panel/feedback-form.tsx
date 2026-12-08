import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactElement,
} from 'react';
import { BlockMessage } from '../../blocks/block-message/block-message';
import { Field } from '../../forms/field/field';
import { Button } from '../../primitives/button/button';
import { Checkbox } from '../../primitives/checkbox/checkbox';
import { Link, type LinkProps } from '../../primitives/link/link';
import { SegmentedControl } from '../../primitives/segmented-control/segmented-control';
import { Textarea } from '../../primitives/textarea/textarea';
import { feedbackPanelStyles } from './feedback-panel.css';

export type FeedbackKind = 'idea' | 'problem' | 'praise';

export type Feedback = {
  kind: FeedbackKind;
  message: string;
  /** The page the person is on. */
  includeContext: boolean;
};

export type FeedbackFormLabels = {
  /** The line above the form. */
  prompt: string;
  /** Names the kind control for assistive technology. */
  kind: string;
  kinds: Record<FeedbackKind, string>;
  message: string;
  messagePlaceholder: string;
  includePage: string;
  send: string;
  sending: string;
  tryAgain: string;
  /** Under the message when sending failed. */
  error: string;
  /** Beside the send button, such as "We'll reply to you@example.com". */
  replyTo: (email: string) => string;
  /** Before the public issue link, such as "Prefer it public?". */
  publicPrompt: string;
  publicIssue: string;
  /** After sending. */
  sent: string;
  sendMore: string;
  /** For `selfHosted`: where to send feedback instead, and its link. */
  selfHosted: string;
  openIssue: string;
};

export type FeedbackFormProps = {
  labels: FeedbackFormLabels;
  /** Where sending is. The host sets it: the form does no sending of its own. */
  status?: 'idle' | 'sending' | 'sent' | 'error';
  onSend: (feedback: Feedback) => void;
  /** Send more, after `sent`. Set `status` back to `idle` here. */
  onSendMore: () => void;
  /** Where The Guild replies: the person's account email. */
  replyTo?: string;
  /**
   * A self-hosted instance. There is no form: Enterprise customers are pointed to their shared
   * Slack channel and everyone else to GitHub issues.
   */
  selfHosted?: boolean;
  /** The Open an issue on GitHub link, for `selfHosted`. */
  issues?: Pick<LinkProps, 'href' | 'render' | 'onClick'>;
  /**
   * The address of a new public GitHub issue, prefilled from the draft. Adds Open as a GitHub
   * issue under the form for an Idea or a Problem, so the person can post it under their own
   * account. Leave the page they are on out of it: the issue is public.
   */
  publicIssueHref?: (draft: Pick<Feedback, 'kind' | 'message'>) => string;
  /** The message field, for a panel to focus when it opens. */
  messageRef?: MutableRefObject<HTMLElement | null>;
};

/** Feedback to The Guild: what kind, the message, and what to send along with it. */
export function FeedbackForm({
  labels,
  status = 'idle',
  onSend,
  onSendMore,
  replyTo,
  selfHosted,
  issues,
  publicIssueHref,
  messageRef,
}: FeedbackFormProps): ReactElement {
  const [kind, setKind] = useState<FeedbackKind>('idea');
  const [message, setMessage] = useState('');
  const [include, setInclude] = useState(true);
  const sending = status === 'sending';
  const contextLabel = useId();
  const ownMessage = useRef<HTMLElement | null>(null);
  const sendMore = useRef<HTMLElement>(null);
  const was = useRef(status);

  // The form and the thanks replace each other, so focus is carried across by hand.
  useLayoutEffect(() => {
    if (status === 'sent' && was.current !== 'sent') {
      sendMore.current?.focus();
    } else if (status !== 'sent' && was.current === 'sent') {
      ownMessage.current?.focus();
    }
    was.current = status;
  }, [status]);

  if (selfHosted) {
    return (
      <BlockMessage
        kind="unavailable"
        action={{ ...issues, kind: 'external', label: labels.openIssue }}
      >
        {labels.selfHosted}
      </BlockMessage>
    );
  }

  if (status === 'sent') {
    return (
      <BlockMessage
        icon
        actionRef={sendMore}
        action={{
          label: labels.sendMore,
          onClick: () => {
            setMessage('');
            onSendMore();
          },
        }}
      >
        {labels.sent}
      </BlockMessage>
    );
  }

  return (
    <form
      className={feedbackPanelStyles.form}
      noValidate
      onSubmit={event => {
        event.preventDefault();
        if (sending || message.trim() === '') {
          return;
        }
        onSend({ kind, message: message.trim(), includeContext: include });
      }}
    >
      <p className={feedbackPanelStyles.prompt}>{labels.prompt}</p>
      <div className={feedbackPanelStyles.kind}>
        <SegmentedControl
          size="sm"
          aria-label={labels.kind}
          value={kind}
          disabled={sending}
          onValueChange={next => setKind(next as FeedbackKind)}
          options={[
            { value: 'idea', label: labels.kinds.idea },
            { value: 'problem', label: labels.kinds.problem },
            { value: 'praise', label: labels.kinds.praise },
          ]}
        />
      </div>
      <Field label={labels.message} error={status === 'error' ? labels.error : undefined}>
        <Textarea
          ref={node => {
            ownMessage.current = node;
            if (messageRef) {
              messageRef.current = node;
            }
          }}
          value={message}
          readOnly={sending}
          placeholder={labels.messagePlaceholder}
          onChange={event => setMessage(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
      </Field>
      <label className={feedbackPanelStyles.context}>
        <Checkbox
          checked={include}
          disabled={sending}
          aria-labelledby={contextLabel}
          onCheckedChange={next => setInclude(next)}
        />
        <span id={contextLabel}>{labels.includePage}</span>
      </label>
      <div className={feedbackPanelStyles.actions}>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={sending || message.trim() === ''}
        >
          {sending ? labels.sending : status === 'error' ? labels.tryAgain : labels.send}
        </Button>
        {replyTo ? (
          <span className={feedbackPanelStyles.reply}>{labels.replyTo(replyTo)}</span>
        ) : null}
      </div>
      {publicIssueHref && kind !== 'praise' ? (
        <p className={feedbackPanelStyles.publicIssue}>
          {labels.publicPrompt}
          <Link
            kind="external"
            href={publicIssueHref({ kind, message: message.trim() })}
            target="_blank"
            rel="noreferrer"
          >
            {labels.publicIssue}
          </Link>
        </p>
      ) : null}
    </form>
  );
}
