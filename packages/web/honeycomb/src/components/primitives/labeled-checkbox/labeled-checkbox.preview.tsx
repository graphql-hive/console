import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  CheckboxList,
  LabeledCheckbox,
  type LabeledCheckboxProps,
} from '@graphql-hive/honeycomb-primitives';
import { Stack } from '../../layouts/stack/stack';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/LabeledCheckbox';

const controls = defineControls({
  label: { type: 'text', default: 'Remove unreachable types' },
  detail: { type: 'text', default: '' },
  density: { type: 'select', options: ['default', 'dense'], default: 'default' },
  disabled: { type: 'boolean', default: false },
});

function Ticking(props: Omit<LabeledCheckboxProps, 'checked' | 'onCheckedChange'>) {
  const [checked, setChecked] = useState(false);
  return <LabeledCheckbox {...props} checked={checked} onCheckedChange={setChecked} />;
}

export const Playground = createPreview({
  controls,
  render: ({ label, detail, density, disabled }) => (
    <div className={foundationsStyles.page}>
      <Ticking
        label={label}
        detail={detail || undefined}
        density={density as 'default' | 'dense'}
        disabled={disabled}
      />
    </div>
  ),
});

export const States = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={3}>
      <LabeledCheckbox label="Unticked" checked={false} onCheckedChange={() => {}} />
      <LabeledCheckbox label="Ticked" checked onCheckedChange={() => {}} />
      <LabeledCheckbox label="Disabled" checked={false} disabled onCheckedChange={() => {}} />
      <LabeledCheckbox label="Disabled, ticked" checked disabled onCheckedChange={() => {}} />
      <LabeledCheckbox
        density="dense"
        label="Include this page"
        checked
        onCheckedChange={() => {}}
      />
    </Stack>
  </div>
));

const channels = [
  { value: 'slack', label: '#graph-changes', detail: 'Slack' },
  { value: 'hook', label: 'Deploy hook', detail: 'Webhook, failing since 16 Nov' },
  { value: 'mail', label: 'Platform team', detail: 'Email' },
];

function Channels() {
  const [value, setValue] = useState<string[]>(['slack']);
  return <CheckboxList density="dense" options={channels} value={value} onValueChange={setValue} />;
}

export const List = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Channels />
  </div>
));
