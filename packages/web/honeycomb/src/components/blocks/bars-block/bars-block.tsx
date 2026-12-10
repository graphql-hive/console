import type { ReactElement, ReactNode } from 'react';
import {
  Button,
  SegmentedControl,
  type ButtonAction,
  type LinkProps,
  type SegmentedControlProps,
} from '@graphql-hive/honeycomb-primitives';
import { Bars, type BarsProps } from '../../data/bars/bars';
import { BlockMessage } from '../block-message/block-message';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';

export type BarsBlockLabels = DataBlockLabels & {
  /** The block's name: "Clients". */
  title: string;
  /** A sentence or two under the head that says what the shares are of. */
  description?: string;
  /** What `empty` says: nothing reported in the range. */
  empty?: string;
};

export type BarsBlockProps = DataBlockOptions & {
  /** `empty` is a range with nothing to share out. */
  state?: DataBlockState | 'empty';
  /** The shares for the grouping that is picked, largest first. */
  items: BarsProps['items'];
  /** How many there are in all, in a chip after the name. */
  count?: ReactNode;
  /** A choice of how to group the shares, such as Clients and Versions. */
  grouping?: Pick<SegmentedControlProps, 'aria-label' | 'value' | 'onValueChange' | 'options'>;
  /** A button under the bars that adds the next ones: "Show 9 more". */
  more?: Pick<ButtonAction, 'label' | 'onClick' | 'disabled'>;
  /** A link under the bars to the whole list: "All 21 clients". */
  link?: LinkProps;
  labels: BarsBlockLabels;
};

/**
 * Shares as bars in a block. Figma's Block / Insights / Clients is this block with a grouping, and
 * Versions is it with a count.
 */
export function BarsBlock({
  state = 'populated',
  items,
  count,
  grouping,
  more,
  link,
  labels,
  variant = 'open',
  ...frame
}: BarsBlockProps): ReactElement {
  return (
    <DataBlock
      {...frame}
      variant={variant}
      label={labels.title}
      count={count}
      state={state === 'empty' ? 'populated' : state}
      labels={labels}
      description={labels.description}
      footer={link}
      message={
        state === 'empty' ? (
          <BlockMessage kind="empty" icon={false}>
            {labels.empty}
          </BlockMessage>
        ) : undefined
      }
      control={grouping ? <SegmentedControl size="sm" {...grouping} /> : undefined}
    >
      <Bars items={items} />
      {more ? (
        <div>
          <Button size="sm" variant="secondary" onClick={more.onClick} disabled={more.disabled}>
            {more.label}
          </Button>
        </div>
      ) : null}
    </DataBlock>
  );
}
