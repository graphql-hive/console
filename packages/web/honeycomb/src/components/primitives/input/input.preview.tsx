import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Field } from '../../forms/field/field';
import { iconNames } from '../../foundations/icon/icon';
import { Stack } from '../../layouts/stack/stack';
import { Input } from './input';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Input';

export const Playground = createPreview({
  controls: defineControls({
    placeholder: { type: 'text', default: 'production' },
    invalid: { type: 'boolean', default: false },
    readOnly: { type: 'boolean', default: false },
    disabled: { type: 'boolean', default: false },
    trailingIcon: { type: 'select', options: ['none', ...iconNames], default: 'none' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.narrow}>
        <Input
          aria-label="Target name"
          placeholder={values.placeholder}
          invalid={values.invalid}
          readOnly={values.readOnly}
          disabled={values.disabled}
          trailingIcon={values.trailingIcon === 'none' ? undefined : values.trailingIcon}
        />
      </div>
    </div>
  ),
});

export const States = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Stack gap={6}>
        <Field label="Target name" help="Lowercase letters, numbers and dashes.">
          <Input defaultValue="products" />
        </Field>
        <Field label="Target name" help="Lowercase letters, numbers and dashes.">
          <Input placeholder="production" />
        </Field>
        <Field label="Target name" error="A target called products already exists.">
          <Input defaultValue="products" />
        </Field>
        <Field label="Target ID" help="Use this in the CLI.">
          <Input readOnly defaultValue="c4f7a0e2-1b9d-4d2a-9a55-0f6c3b1e7d42" />
        </Field>
        <Field label="Expires">
          <Input defaultValue="2 Mar 2027" trailingIcon="calendar-blank" />
        </Field>
        <Field label="Target name" help="Only the owner can rename a target.">
          <Input disabled defaultValue="products" />
        </Field>
      </Stack>
    </div>
  </div>
));
