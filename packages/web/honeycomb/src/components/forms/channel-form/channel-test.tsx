import type { ReactElement } from 'react';
import { Button, Status } from '@graphql-hive/honeycomb-primitives';
import { channelFormStyles as styles } from './channel-form.css';

export type ChannelTestProps = {
  /** `sending` waits for the channel's answer; `delivered` and `failed` show it. */
  state?: 'idle' | 'sending' | 'delivered' | 'failed';
  /** What the channel answered, as the delivery log words it: "Delivered, 200 OK". */
  result?: string;
  /** For a destination that isn't valid yet. */
  disabled?: boolean;
  onTest: () => void;
  labels: {
    /** "Send a test". */
    test: string;
    /** The button while the test is on its way: "Sending…" */
    sending: string;
  };
};

/** Figma's Test row: sends one real message to a channel and shows what it answered. */
export function ChannelTest({
  state = 'idle',
  result,
  disabled = false,
  onTest,
  labels,
}: ChannelTestProps): ReactElement {
  const sending = state === 'sending';
  return (
    <div className={styles.test}>
      <Button
        size="sm"
        variant="secondary"
        disabled={disabled || sending}
        focusableWhenDisabled
        onClick={onTest}
      >
        {sending ? labels.sending : labels.test}
      </Button>
      {result && (state === 'delivered' || state === 'failed') ? (
        <span role="status" className={styles.result}>
          <Status tone={state === 'delivered' ? 'success' : 'danger'}>{result}</Status>
        </span>
      ) : null}
    </div>
  );
}
