import { useState } from 'react';
import { Button, Input, Select, Toggle } from '@graphql-hive/honeycomb-primitives';
import { isSetValue, textValue, valueText, type VariableShape } from './variable-fields';
import type { VariablesFormLabels } from './variables-form.labels';
import { variablesFormStyles as styles } from './variables-form.css';

// The inputs at the end of a variable's row, one per kind of scalar.

export const ScalarInput = ({
  name,
  placeholder,
  value,
  reads,
  invalid,
  onValue,
}: {
  name: string;
  placeholder: string;
  value: unknown;
  reads: Extract<VariableShape, { kind: 'scalar' }>['reads'];
  invalid?: boolean;
  onValue: (value: unknown) => void;
}) => {
  // What is being typed is kept as typed until the input is left, so "1." is not rewritten to "1".
  const [draft, setDraft] = useState<string>();

  return (
    <Input
      size="sm"
      code
      aria-label={name}
      autoComplete="off"
      spellCheck={false}
      placeholder={placeholder}
      invalid={invalid}
      value={draft ?? valueText(value)}
      onChange={event => {
        setDraft(event.target.value);
        onValue(textValue(event.target.value, reads));
      }}
      onBlur={() => setDraft(undefined)}
    />
  );
};

const NOT_SET = '';

// A value that can only be one of a few is picked, not typed. A value that is none of them, such
// as one typed in the JSON view, stays an input so it can be seen and fixed.
export const ScalarSelect = ({
  name,
  placeholder,
  value,
  options,
  invalid,
  onValue,
  labels,
}: {
  name: string;
  placeholder: string;
  value: unknown;
  options: readonly unknown[];
  invalid?: boolean;
  onValue: (value: unknown) => void;
  labels: VariablesFormLabels;
}) => (
  <Select
    size="sm"
    code
    aria-label={name}
    placeholder={placeholder}
    invalid={invalid}
    value={isSetValue(value) ? valueText(value) : undefined}
    onValueChange={picked =>
      onValue(picked === NOT_SET ? undefined : options.find(option => valueText(option) === picked))
    }
    options={[
      ...options.map(option => ({ value: valueText(option), label: valueText(option) })),
      ...(isSetValue(value) ? [{ value: NOT_SET, label: labels.notSet }] : []),
    ]}
  />
);

// A Boolean is a switch. Off also draws a Boolean with no value, which the text beside it tells
// apart from false, and the x takes the value away again.
export const ScalarToggle = ({
  name,
  placeholder,
  value,
  invalid,
  onValue,
  labels,
}: {
  name: string;
  placeholder: string;
  value: boolean | undefined;
  invalid?: boolean;
  onValue: (value: unknown) => void;
  labels: VariablesFormLabels;
}) => (
  <div className={styles.toggle}>
    <Toggle
      aria-label={name}
      checked={value === true}
      invalid={invalid}
      onCheckedChange={onValue}
    />
    <span className={value === undefined ? styles.toggleUnset : styles.toggleValue}>
      {value === undefined ? placeholder : String(value)}
    </span>
    {value === undefined ? null : (
      <Button
        iconOnly
        variant="ghost"
        size="xs"
        icon="x"
        label={labels.clear(name)}
        onClick={() => onValue(undefined)}
      />
    )}
  </div>
);
