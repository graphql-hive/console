import { useState, type ReactElement } from 'react';
import { SegmentedControl, type SegmentedControlProps } from '@graphql-hive/honeycomb-primitives';

type HeldSegmentedControlProps = Omit<SegmentedControlProps, 'value' | 'onValueChange'> & {
  /** The segment selected to begin with. */
  start: string;
};

/** A SegmentedControl that holds its own value, for a preview with no state of its own. */
export function HeldSegmentedControl({ start, ...rest }: HeldSegmentedControlProps): ReactElement {
  const [value, setValue] = useState(start);
  return <SegmentedControl {...rest} value={value} onValueChange={setValue} />;
}
