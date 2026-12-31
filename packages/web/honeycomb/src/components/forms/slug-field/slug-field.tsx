import type { ReactElement, ReactNode } from 'react';
import { Field, Input } from '@graphql-hive/honeycomb-primitives';

export type SlugFieldProps = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  /** What a slug is for, under the field. */
  help?: ReactNode;
  /** Why the slug was turned down, such as one that is taken. */
  error?: ReactNode;
  /** While the request is on its way, or for a person who can't change it. */
  readOnly?: boolean;
  /** While there is no slug yet. */
  disabled?: boolean;
};

/** The slug of an organization, project or target: no spell check and no autofill. */
export function SlugField({
  label,
  value,
  onValueChange,
  placeholder,
  help,
  error,
  readOnly,
  disabled,
}: SlugFieldProps): ReactElement {
  return (
    <Field label={label} help={help} error={error}>
      <Input
        name="slug"
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        value={value}
        readOnly={readOnly}
        disabled={disabled}
        onValueChange={onValueChange}
      />
    </Field>
  );
}
