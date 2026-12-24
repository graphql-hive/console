import type { ReactElement, ReactNode } from 'react';
import { BlockMessage, type BlockMessageProps } from '../block-message/block-message';
import { Block, type BlockProps, type BlockStyleLabels } from './block';

/**
 * What every block that loads data can be in. `no-access` is a block this person may not read. A
 * block adds its own, such as `no-data`.
 */
export type DataBlockState = 'populated' | 'loading' | 'error' | 'no-access';

/** The wording every block that loads data needs, with the Card style choice. */
export type DataBlockLabels = BlockStyleLabels & {
  /** What `error` says: "Couldn't load this block." */
  error: string;
  retry: string;
  /** What `no-access` says: the permission that is missing, and who can add it. */
  noAccess: string;
};

/** What every block that loads data takes, whatever it shows. */
export type DataBlockOptions = Pick<BlockProps, 'variant' | 'onVariantChange'> & {
  /** Asks for the data again, from the `error` state. */
  onRetry?: () => void;
};

export type DataBlockProps = Omit<BlockProps, 'loading' | 'styleLabels'> &
  DataBlockOptions & {
    /** `empty` shows `empty`'s sentence in place of the content: there is nothing to show yet. */
    state: DataBlockState | 'empty';
    /** What `empty` says, with one way forward, such as Edit filter. */
    empty?: { text: ReactNode; action?: BlockMessageProps['action'] };
    /** Stands in for the content, for a state of the block's own. It drops the footer too. */
    message?: ReactNode;
    labels: DataBlockLabels;
  };

/**
 * The frame of a block that loads its own data: the skeleton while it loads, a message with Retry
 * when it couldn't, the permission it needs when this person may not read it, and the Card style
 * choice behind the pencil.
 */
export function DataBlock({
  state: given,
  empty,
  message: own,
  labels,
  onRetry,
  footer,
  children,
  label,
  labelRender,
  variant,
  onVariantChange,
  ...block
}: DataBlockProps): ReactElement {
  const state = given === 'empty' ? 'populated' : given;
  const message =
    given === 'empty' && empty ? (
      <BlockMessage kind="empty" action={empty.action}>
        {empty.text}
      </BlockMessage>
    ) : (
      own
    );
  if (state === 'no-access') {
    // Only the name stays: the counts, controls and filters would say something about the data.
    return (
      <Block
        label={label}
        labelRender={labelRender}
        variant={variant}
        onVariantChange={onVariantChange}
        styleLabels={labels}
      >
        <BlockMessage kind="no-access">{labels.noAccess}</BlockMessage>
      </Block>
    );
  }
  const replaced = state === 'error' || (state === 'populated' && message !== undefined);
  return (
    <Block
      {...block}
      label={label}
      labelRender={labelRender}
      variant={variant}
      onVariantChange={onVariantChange}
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
