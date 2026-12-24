import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ChoiceField } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/ChoiceField';

const options = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
];

function Held({ size, help, error, disabled }: Record<string, boolean>): ReactElement {
  const [value, setValue] = useState('normal');
  return (
    <ChoiceField
      label="Priority"
      size={size ? 'sm' : 'md'}
      help={help ? 'High gets an answer within a working day.' : undefined}
      error={error ? 'Pick a priority.' : undefined}
      disabled={disabled}
      value={value}
      onValueChange={setValue}
      options={options}
    />
  );
}

/** A label over a segmented control, lined up with the Fields around it. `sm` is for popovers. */
export const Playground = createPreview({
  controls: defineControls({
    size: { type: 'boolean', default: false },
    help: { type: 'boolean', default: true },
    error: { type: 'boolean', default: false },
    disabled: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.narrow}>
        <Held {...values} />
      </div>
    </div>
  ),
});
