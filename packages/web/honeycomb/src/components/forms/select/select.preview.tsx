import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Select } from '@graphql-hive/honeycomb-primitives';
import { roleOptions } from '../../../fixtures/membership';
import { Field } from '../field/field';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/Select';

function Held({ picked, disabled }: { picked: boolean; disabled: boolean }): ReactElement {
  const [value, setValue] = useState(picked ? 'viewer' : undefined);
  return (
    <div style={{ width: '30.75rem' }}>
      <Field label="Role" help={roleOptions.find(option => option.value === value)?.description}>
        <Select
          aria-label="Role"
          value={value}
          onValueChange={setValue}
          options={roleOptions}
          placeholder="Pick a role"
          disabled={disabled}
        />
      </Field>
    </div>
  );
}

/** Figma's role field: an Input with a caret that opens a menu as wide as the field. */
export const Playground = createPreview({
  controls: defineControls({
    picked: { type: 'boolean', default: true },
    disabled: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Held key={String(values.picked)} {...values} />
    </div>
  ),
});

function SmallHeld(): ReactElement {
  const [value, setValue] = useState<string>();
  return (
    <div style={{ width: '12rem' }}>
      <Select
        size="sm"
        code
        aria-label="$sort"
        value={value}
        onValueChange={setValue}
        options={['NEWEST', 'PRICE_UP', 'PRICE_DOWN'].map(name => ({ value: name, label: name }))}
        placeholder="Sort"
      />
    </div>
  );
}

// 24 high with the value in the code font, for a dense row beside small inputs.
export const SmallCode = createPreview({
  label: 'Small, code',
  render: () => (
    <div className={foundationsStyles.page}>
      <SmallHeld />
    </div>
  ),
});
