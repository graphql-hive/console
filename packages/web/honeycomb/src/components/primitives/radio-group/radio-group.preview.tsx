import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { RadioGroup, type RadioOption } from '@graphql-hive/honeycomb-primitives';
import { Stack } from '../../layouts/stack/stack';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/RadioGroup';

type Retention = '7d' | '30d' | '1y';

const retention: RadioOption<Retention>[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '1y', label: '1 year' },
];

type Model = 'federation' | 'single' | 'stitching';

const models: RadioOption<Model>[] = [
  {
    value: 'federation',
    label: 'Federation',
    description: 'Several subgraphs composed into one supergraph.',
  },
  { value: 'single', label: 'Single', description: 'One schema served by one service.' },
  {
    value: 'stitching',
    label: 'Stitching',
    description: 'Schemas merged at the gateway, with a name long enough to wrap onto two lines.',
  },
];

function Radios(props: { direction?: 'column' | 'row'; disabled?: boolean; off?: Retention }) {
  const [value, setValue] = useState<Retention>('30d');
  return (
    <RadioGroup
      aria-label="Retention"
      options={retention.map(option => ({ ...option, disabled: option.value === props.off }))}
      value={value}
      onValueChange={setValue}
      direction={props.direction}
      disabled={props.disabled}
    />
  );
}

function Cards(props: { direction?: 'column' | 'row'; disabled?: boolean; off?: Model }) {
  const [value, setValue] = useState<Model>('federation');
  return (
    <RadioGroup
      kind="card"
      aria-label="Project type"
      options={models.map(option => ({ ...option, disabled: option.value === props.off }))}
      value={value}
      onValueChange={setValue}
      direction={props.direction}
      disabled={props.disabled}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    kind: { type: 'radio', options: ['radio', 'card'], default: 'radio' },
    direction: { type: 'radio', options: ['column', 'row'], default: 'column' },
    disabled: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        {values.kind === 'card' ? (
          <Cards direction={values.direction} disabled={values.disabled} />
        ) : (
          <Radios direction={values.direction} disabled={values.disabled} />
        )}
      </div>
    </div>
  ),
});

export const Radio = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={8}>
      <Radios />
      <Radios direction="row" />
      <Radios off="1y" />
      <Radios disabled />
    </Stack>
  </div>
));

export const Card = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <Stack gap={8}>
        <Cards direction="row" />
        <Cards />
        <Cards direction="row" off="stitching" />
      </Stack>
    </div>
  </div>
));
