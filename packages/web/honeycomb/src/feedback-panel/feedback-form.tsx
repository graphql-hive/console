import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactElement,
} from 'react';
import { BlockMessage } from '../block-message/block-message';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import { Field } from '../field/field';
import { Input } from '../input/input';
import { Link, type LinkProps } from '../link/link';
import { Segment, SegmentedControl } from '../segmented-control/segmented-control';
import { Textarea } from '../textarea/textarea';
import * as styles from './feedback-panel.css';

export type FeedbackKind = 'idea' | 'problem' | 'praise';

export type Feedback = {
  kind: FeedbackKind;
  message: string;
  /** The page the person is on, or the Hive version when self-hosted. */
  includeContext: boolean;
  /** Self-hosted only, and only when the person typed one. */
  email?: string;
};

export type FeedbackFormProps = {
  /** Where sending is. The host sets it: the form does no sending of its own. */
  status?: 'idle' | 'sending' | 'sent' | 'error';
  onSend: (feedback: Feedback) => void;
  /** Send more, after `sent`. Set `status` back to `idle` here. */
  onSendMore: () => void;
  /** Where replies go: the person's account email. Hive Cloud only. */
  replyTo?: string;
  /** A self-hosted instance: asks for an optional email and offers the Hive version instead of the page. */
  selfHosted?: boolean;
  /** The instance can't reach The Guild. Shows the way to GitHub instead of the form. */
  offline?: boolean;
  /** The Open an issue on GitHub link, for `offline`. */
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
  status = 'idle',
  onSend,
  onSendMore,
  replyTo,
  selfHosted,
  offline,
  issues,
  publicIssueHref,
  messageRef,
}: FeedbackFormProps): ReactElement {
  const [kind, setKind] = useState<FeedbackKind>('idea');
  const [message, setMessage] = useState('');
  const [include, setInclude] = useState(true);
  const [email, setEmail] = useState('');
  const sending = status === 'sending';
  const contextLabel = useId();
  const ownMessage = useRef<HTMLElement | null>(null);
  const sendMore = useRef<HTMLAnchorElement>(null);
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

  if (offline) {
    return (
      <BlockMessage
        kind="unavailable"
        action={
          <Link kind="internal" {...issues}>
            Open an issue on GitHub
          </Link>
        }
      >
        This instance can’t reach The Guild, so feedback can’t be sent from here.
      </BlockMessage>
    );
  }

  if (status === 'sent') {
    return (
      <BlockMessage
        icon
        action={
          <Link
            ref={sendMore}
            kind="internal"
            href="#"
            onClick={event => {
              event.preventDefault();
              setMessage('');
              onSendMore();
            }}
          >
            Send more
          </Link>
        }
      >
        Thanks. Your feedback is on its way to The Guild.
      </BlockMessage>
    );
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={event => {
        event.preventDefault();
        if (sending || message.trim() === '') {
          return;
        }
        onSend({
          kind,
          message: message.trim(),
          includeContext: include,
          ...(selfHosted && email.trim() ? { email: email.trim() } : {}),
        });
      }}
    >
      <p className={styles.prompt}>
        Tell The Guild what to fix or build next. We read every message.
      </p>
      <div className={styles.kind}>
        <SegmentedControl
          size="sm"
          aria-label="Kind of feedback"
          value={kind}
          disabled={sending}
          onValueChange={next => setKind(next as FeedbackKind)}
        >
          <Segment value="idea">Idea</Segment>
          <Segment value="problem">Problem</Segment>
          <Segment value="praise">Praise</Segment>
        </SegmentedControl>
      </div>
      <Field
        label="Your feedback"
        error={status === 'error' ? 'Couldn’t send. Your text is kept, so try again.' : undefined}
      >
        <Textarea
          ref={node => {
            ownMessage.current = node;
            if (messageRef) {
              messageRef.current = node;
            }
          }}
          value={message}
          readOnly={sending}
          placeholder="What would make Hive better for you?"
          onChange={event => setMessage(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
      </Field>
      {selfHosted ? (
        <Field label="Email (optional)">
          <Input
            type="email"
            value={email}
            readOnly={sending}
            placeholder="So we can reply"
            onChange={event => setEmail(event.target.value)}
          />
        </Field>
      ) : null}
      <label className={styles.context}>
        <Checkbox
          checked={include}
          disabled={sending}
          aria-labelledby={contextLabel}
          onCheckedChange={next => setInclude(next)}
        />
        <span id={contextLabel}>
          {selfHosted ? 'Include your Hive version' : 'Include the page you’re on'}
        </span>
      </label>
      <div className={styles.actions}>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={sending || message.trim() === ''}
        >
          {sending ? 'Sending…' : status === 'error' ? 'Try again' : 'Send feedback'}
        </Button>
        {replyTo && !selfHosted ? (
          <span className={styles.reply}>Replies go to {replyTo}</span>
        ) : null}
      </div>
      {selfHosted ? (
        <p className={styles.note}>
          Sent to The Guild over the internet. Nothing else leaves your instance.
        </p>
      ) : null}
      {publicIssueHref && kind !== 'praise' ? (
        <p className={styles.publicIssue}>
          Prefer it public?
          <Link
            kind="external"
            href={publicIssueHref({ kind, message: message.trim() })}
            target="_blank"
            rel="noreferrer"
          >
            Open as a GitHub issue
          </Link>
        </p>
      ) : null}
    </form>
  );
}
