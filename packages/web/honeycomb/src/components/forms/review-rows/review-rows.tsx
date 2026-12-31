import type { ReactElement, ReactNode } from 'react';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import { reviewRowsStyles } from './review-rows.css';

export type ReviewRowEntry = {
  /** The field's label, as it was on its step. */
  label: ReactNode;
  /** What the person entered, in words. */
  value: ReactNode;
};

export type ReviewRowsProps = {
  /** The answers, in the order they were asked. */
  items: readonly ReviewRowEntry[];
};

function ReviewRowsItem({ label, value }: ReviewRowEntry): ReactElement {
  return (
    <Stack gap={1}>
      <dt className={reviewRowsStyles.label}>{label}</dt>
      <dd className={reviewRowsStyles.value}>{value}</dd>
    </Stack>
  );
}

/** What the person entered, read back on the last step of a form before it is sent. */
export function ReviewRows({ items }: ReviewRowsProps): ReactElement {
  return (
    <Stack gap={4} render={<dl />}>
      {items.map((item, index) => (
        <ReviewRowsItem key={index} {...item} />
      ))}
    </Stack>
  );
}
