import type { ReactElement, ReactNode } from 'react';
import { BlockMessage } from '../block-message/block-message';
import { Block, type BlockProps, type BlockStyleLabels } from './block';

/** What every block that loads data can be in. A block adds its own, such as `no-data`. */
export type DataBlockState = 'populated' | 'loading' | 'error';

/** The wording every block that loads data needs, with the Card style choice. */
export type DataBlockLabels = BlockStyleLabels & {
  /** What `error` says: "Couldn't load this block." */
  error: string;
  retry: string;
};

/** What every block that loads data takes, whatever it shows. */
export type DataBlockOptions = Pick<BlockProps, 'variant' | 'onVariantChange'> & {
  /** Asks for the data again, from the `error` state. */
  onRetry?: () => void;
};

export type DataBlockProps = Omit<BlockProps, 'loading' | 'styleLabels'> &
  DataBlockOptions & {
    state: DataBlockState;
    /** Stands in for the content, for a state of the block's own. It drops the footer too. */
    message?: ReactNode;
    labels: DataBlockLabels;
  };

/**
 * The frame of a block that loads its own data: the skeleton while it loads, a message with Retry
 * when it couldn't, and the Card style choice behind the pencil.
 */
export function DataBlock({
  state,
  message,
  labels,
  onRetry,
  footer,
  children,
  ...block
}: DataBlockProps): ReactElement {
  const replaced = state === 'error' || (state === 'populated' && message !== undefined);
  return (
    <Block
      {...block}
      styleLabels={labels}
      loading={state === 'loading'}
      footer={replaced ? undefined : footer}
    >
      {state === 'error' ? (
        <BlockMessage
          kind="error"
          action={onRetry ? { label: labels.retry, onClick: onRetry } : undefined}
        >
          {labels.error}
        </BlockMessage>
      ) : (
        (message ?? children)
      )}
    </Block>
  );
}
