import type { ReactElement, ReactNode } from 'react';
import { Facts, type FactEntry } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { supportStyles as styles } from './support.css';

export type AboutTicketProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  state?: 'default' | 'loading';
  /** Status, priority, ID, who opened it and when, top to bottom. */
  facts: readonly FactEntry[];
  /** What the ticket's priority means, under the facts. */
  note?: ReactNode;
  labels: {
    /** The block's name: "About this ticket". */
    title: string;
  };
};

/** Figma's About ticket: the facts of one ticket, in a tray beside its conversation. */
export function AboutTicket({
  state = 'default',
  facts,
  note,
  labels,
  ...style
}: AboutTicketProps): ReactElement {
  return (
    <Block
      variant="tray"
      {...style}
      label={labels.title}
      loading={state === 'loading'}
      skeleton="list"
    >
      <div className={styles.about}>
        <Facts items={facts} />
        {note ? <p className={styles.note}>{note}</p> : null}
      </div>
    </Block>
  );
}
