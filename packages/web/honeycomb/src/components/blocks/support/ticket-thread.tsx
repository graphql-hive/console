import type { ReactElement, ReactNode } from 'react';
import { Banner, Button, Field, Row, Stack, Textarea } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { SupportMessage, type SupportMessageProps } from './support-message';
import { supportStyles as styles } from './support.css';

export type TicketMessage = Omit<SupportMessageProps, 'children'> & {
  id: string;
  body: ReactNode;
};

export type TicketThreadLabels = {
  /** The block's name: "Conversation". */
  title: string;
  /** Names the reply box: "Reply". */
  reply: string;
  placeholder: string;
  send: string;
  /** The button while the reply is on its way: "Sending…" */
  sending: string;
  /** Over the box when the reply couldn't be sent. */
  error: ReactNode;
  retry: string;
};

export type TicketThreadProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** `sending` locks the box until the reply is in the conversation; `error` keeps what was typed. */
  state?: 'open' | 'sending' | 'error' | 'loading';
  /** Oldest first. */
  messages: readonly TicketMessage[];
  /** What is typed in the reply box. */
  reply: string;
  onReplyChange: (reply: string) => void;
  /** Send reply was pressed, or Try again after a failure. */
  onSend: () => void;
  labels: TicketThreadLabels;
};

function TicketThreadItem({ body, id: _id, ...message }: TicketMessage): ReactElement {
  return (
    <li>
      <SupportMessage {...message}>{body}</SupportMessage>
    </li>
  );
}

/**
 * Figma's Ticket thread: the conversation with the Hive team, oldest first, and the reply box,
 * which is always at the end.
 */
export function TicketThread({
  state = 'open',
  messages,
  reply,
  onReplyChange,
  onSend,
  labels,
  ...style
}: TicketThreadProps): ReactElement {
  const loading = state === 'loading';
  const sending = state === 'sending';
  return (
    <Block
      variant="panel"
      {...style}
      label={labels.title}
      count={loading ? undefined : messages.length}
      loading={loading}
      skeleton="list"
    >
      <div className={styles.thread}>
        <Stack gap={5} render={<ul />}>
          {messages.map(message => (
            <TicketThreadItem key={message.id} {...message} />
          ))}
        </Stack>
        <Stack
          gap={3}
          render={
            <form
              onSubmit={event => {
                event.preventDefault();
                if (!sending) {
                  onSend();
                }
              }}
            />
          }
        >
          {state === 'error' ? (
            <Banner tone="danger" action={{ label: labels.retry, onClick: onSend }}>
              {labels.error}
            </Banner>
          ) : null}
          <Field label={labels.reply}>
            <Textarea
              value={reply}
              placeholder={labels.placeholder}
              readOnly={sending}
              onChange={event => onReplyChange(event.currentTarget.value)}
            />
          </Field>
          <Row gap={2} align="stretch">
            <Button type="submit" variant="primary" size="sm" disabled={sending}>
              {sending ? labels.sending : labels.send}
            </Button>
          </Row>
        </Stack>
      </div>
    </Block>
  );
}
