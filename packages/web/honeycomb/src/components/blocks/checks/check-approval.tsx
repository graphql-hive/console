import type { ReactElement, ReactNode } from 'react';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { checksStyles as styles } from './checks.css';

export type CheckApprovalProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** What the approver wrote. Left out when they wrote nothing. */
  comment?: ReactNode;
  /** Who approved and what it covers: "Kim, for this check and later checks on acme/api#408". */
  by: ReactNode;
  labels: {
    /** The block's name: "Approval". */
    title: string;
  };
};

/** Figma's Approval block on an approved check: the approver's comment and what it covers. */
export function CheckApproval({
  comment,
  by,
  labels,
  variant = 'tray',
  ...style
}: CheckApprovalProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <Stack gap={1.5}>
        {comment ? <p className={styles.comment}>{comment}</p> : null}
        <p className={styles.by}>{by}</p>
      </Stack>
    </Block>
  );
}
