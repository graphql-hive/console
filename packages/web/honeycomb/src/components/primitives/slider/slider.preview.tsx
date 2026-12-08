import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Stack } from '../../layouts/stack/stack';
import { Text } from '../text/text';
import { Slider } from './slider';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Slider';

function One(props: { min?: number; max?: number; step?: number; disabled?: boolean }) {
  const [value, setValue] = useState(50);
  return (
    <Stack gap={1}>
      <Slider label="Sample rate" {...props} value={value} onValueChange={setValue} />
      <Text tone="secondary">{value}%</Text>
    </Stack>
  );
}

function Two(props: { disabled?: boolean }) {
  const [value, setValue] = useState<readonly [number, number]>([200, 800]);
  return (
    <Stack gap={1}>
      <Slider
        label={['Shortest duration', 'Longest duration']}
        min={0}
        max={2000}
        step={50}
        {...props}
        value={value}
        onValueChange={setValue}
      />
      <Text tone="secondary">
        {value[0]}–{value[1]}ms
      </Text>
    </Stack>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    thumbs: { type: 'select', options: ['one', 'two'], default: 'one' },
    step: { type: 'number', default: 1 },
    disabled: { type: 'boolean', default: false },
  }),
  render: ({ thumbs, step, disabled }) => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.narrow}>
        {thumbs === 'two' ? <Two disabled={disabled} /> : <One step={step} disabled={disabled} />}
      </div>
    </div>
  ),
});

export const Thumbs = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Stack gap={6}>
        <One />
        <Two />
        <One step={25} />
        <One disabled />
        <Two disabled />
      </Stack>
    </div>
  </div>
));
