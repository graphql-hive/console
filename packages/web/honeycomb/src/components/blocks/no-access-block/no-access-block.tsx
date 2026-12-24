import type { ReactElement, ReactNode } from 'react';
import { BlockMessage } from '../block-message/block-message';
import { Block, type BlockProps } from '../block/block';
import { noAccessBlockStyles } from './no-access-block.css';

export type NoAccessBlockLabels = {
  /** What the person can't reach: "Manage subscription". */
  title: string;
  /** The permission that is missing, and who can add it. */
  message: ReactNode;
};

export type NoAccessBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  labels: NoAccessBlockLabels;
};

/**
 * What a page or a section shows in place of its blocks when this person may not see them. A
 * block that loads its own data has a `no-access` state instead.
 */
export function NoAccessBlock({
  labels,
  variant = 'tray',
  ...style
}: NoAccessBlockProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <div className={noAccessBlockStyles.message}>
        <BlockMessage kind="no-access">{labels.message}</BlockMessage>
      </div>
    </Block>
  );
}
