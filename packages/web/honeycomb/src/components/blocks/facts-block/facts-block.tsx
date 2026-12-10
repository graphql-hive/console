import type { ReactElement, ReactNode } from 'react';
import {
  Facts,
  Link,
  type FactEntry,
  type FactsProps,
  type LinkProps,
} from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { factsBlockStyles as styles } from './facts-block.css';

export type FactsBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  state?: 'default' | 'loading';
  /** How many facts there are, in a chip after the name, for a list of like things. */
  count?: BlockProps['count'];
  /** The facts, top to bottom. */
  facts: readonly FactEntry[];
  /** `dense` sets the facts 4px apart, as beside a report. */
  density?: FactsProps['density'];
  /** A sentence under the facts, such as what a ticket's priority means. */
  note?: ReactNode;
  /** A link under the facts, to where they are decided: "App rules". */
  link?: LinkProps;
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
  count,
  density,
  note,
  link,
  labels,
  variant = 'tray',
  ...style
}: FactsBlockProps): ReactElement {
  return (
    <Block
      {...style}
      variant={variant}
      label={labels.title}
      count={count}
      loading={state === 'loading'}
      skeleton="list"
    >
      <div className={styles.content}>
        <Facts items={facts} density={density} />
        {note ? <p className={styles.note}>{note}</p> : null}
        {link ? <Link kind="internal" {...link} /> : null}
      </div>
    </Block>
  );
}
