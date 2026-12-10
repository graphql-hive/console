import type { ReactElement, ReactNode } from 'react';
import { ReviewThread, type ReviewThreadProps } from '../../patterns/review-comment/review-thread';
import { Block, type BlockProps } from '../block/block';
import { proposalsStyles as styles } from './proposals.css';

export type ProposalThread = ReviewThreadProps & { id: string };

export type ProposalCommentsProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /** The thread being started first, then the open ones, then the resolved. */
  threads: readonly ProposalThread[];
  /** How many threads there are. Left out when there are none. */
  count?: ReactNode;
  /**
   * A sentence under the threads: how to start one when there are none, what a changed line means,
   * or the permission that commenting needs.
   */
  note?: ReactNode;
  labels: {
    /** The block's name: "Comments". */
    title: string;
  };
};

function CommentThread({ thread }: { thread: ProposalThread }): ReactElement {
  const { id: _id, ...props } = thread;
  return <ReviewThread {...props} />;
}

/** Figma's Comments tray beside a proposal's diff: its threads, one per schema coordinate. */
export function ProposalComments({
  threads,
  count,
  note,
  labels,
  variant = 'tray',
  ...style
}: ProposalCommentsProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title} count={count}>
      <div className={styles.threads}>
        {threads.map(thread => (
          <CommentThread key={thread.id} thread={thread} />
        ))}
        {note ? <p className={styles.note}>{note}</p> : null}
      </div>
    </Block>
  );
}
