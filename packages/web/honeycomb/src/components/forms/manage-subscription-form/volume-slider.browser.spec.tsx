import { useState, type ReactElement } from 'react';
import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from '../../../testing/render';
import { VolumeSlider } from './volume-slider';

function Held({ onChange }: { onChange: (value: number) => void }): ReactElement {
  const [value, setValue] = useState(9);
  return (
    <div style={{ width: 564 }}>
      <VolumeSlider
        label="Reserved volume"
        value={value}
        onValueChange={next => {
          setValue(next);
          onChange(next);
        }}
        min={1}
        max={5000}
        ticks={[]}
        valueText={millions => `${millions}M`}
      />
    </div>
  );
}

test('an arrow key moves one round value, however far apart they are on the track', async () => {
  const seen: number[] = [];
  const host = render(<Held onChange={value => seen.push(value)} />);
  // Tab gives the page the keyboard; not every browser stops on a range input with it.
  await userEvent.tab();
  host.querySelector<HTMLElement>('input[type="range"]')!.focus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowLeft}');
  expect(seen).toEqual([10, 15, 20, 15]);
});

test('reads out the volume, not where the thumb is on the track', () => {
  const host = render(<Held onChange={() => undefined} />);
  expect(host.querySelector('input[type="range"]')?.getAttribute('aria-valuetext')).toBe('9M');
});
