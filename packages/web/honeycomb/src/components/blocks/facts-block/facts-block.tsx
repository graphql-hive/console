import type { ReactElement, ReactNode } from 'react';
import { Facts, type FactEntry } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { factsBlockStyles as styles } from './facts-block.css';

export type FactsBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  state?: 'default' | 'loading';
  /** The facts, top to bottom. */
  facts: readonly FactEntry[];
  /** A sentence under the facts, such as what a ticket's priority means. */
  note?: ReactNode;
  labels: {
    /** The block's name: "About this channel". */
    title: string;
  };
};

/**
 * What one thing is, as a list of facts in a tray beside its page: Figma's About this ticket and
 * About this channel.
 */
export function FactsBlock({
  state = 'default',
  facts,
  note,
  labels,
  variant = 'tray',
  ...style
}: FactsBlockProps): ReactElement {
  return (
    <Block
      {...style}
      variant={variant}
      label={labels.title}
      loading={state === 'loading'}
      skeleton="list"
    >
      <div className={styles.content}>
        <Facts items={facts} />
        {note ? <p className={styles.note}>{note}</p> : null}
      </div>
    </Block>
  );
}
