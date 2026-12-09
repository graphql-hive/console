import type { ReactElement, ReactNode } from 'react';
import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';

export type ProjectTypeOption = {
  value: string;
  /** "Monolith", "Federation", "Stitching". */
  label: string;
  /** What the type is, shown under the control while it is picked. */
  description: ReactNode;
};

export type ProjectTypeInputProps = {
  /** The field's label: "Project type". */
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly ProjectTypeOption[];
  disabled?: boolean;
};

/** Figma's ProjectTypeInput: the type of a new project, with the picked type explained under it. */
export function ProjectTypeInput({
  label,
  value,
  onValueChange,
  options,
  disabled,
}: ProjectTypeInputProps): ReactElement {
  return (
    <Field label={label} help={options.find(option => option.value === value)?.description}>
      <div>
        <SegmentedControl
          aria-label={label}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          options={options.map(option => ({ value: option.value, label: option.label }))}
        />
      </div>
    </Field>
  );
}
