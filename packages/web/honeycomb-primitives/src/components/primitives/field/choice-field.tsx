import type { ReactElement, ReactNode } from 'react';
import {
  SegmentedControl,
  type SegmentedControlProps,
} from '../segmented-control/segmented-control';
import { Field } from './field';
import { fieldStyles } from './field.css';

export type ChoiceFieldProps = Pick<
  SegmentedControlProps,
  'value' | 'onValueChange' | 'options' | 'size' | 'disabled'
> & {
  /** Over the control, and its name for assistive technology. */
  label: string;
  /** One line under the control, such as what the chosen segment does. */
  help?: ReactNode;
  error?: ReactNode;
};

/** A field whose control is a segmented control: a label over a few choices on one line. */
export function ChoiceField({ label, help, error, ...control }: ChoiceFieldProps): ReactElement {
  return (
    <Field label={label} help={help} error={error}>
      <span className={fieldStyles.choice}>
        <SegmentedControl aria-label={label} {...control} />
      </span>
    </Field>
  );
}
