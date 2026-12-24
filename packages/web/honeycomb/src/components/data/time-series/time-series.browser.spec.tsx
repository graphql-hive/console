import { expect, it } from 'vitest';
import { render } from '../../../testing/render';
import { TimeSeries } from './time-series';

const drawnWidth = () => Number(document.querySelector('svg')!.getAttribute('width'));

it('redraws at the width its container is resized to', async () => {
  const host = render(
    <div data-testid="box" style={{ width: 600 }}>
      <TimeSeries
        label="Requests"
        series={[{ label: 'Requests', color: 'accent', values: [1, 4, 2, 6, 3] }]}
        yMax={8}
        yTicks={[{ at: 0.5, label: '4' }]}
        formatPoint={index => String(index)}
        formatValue={value => String(value)}
      />
    </div>,
  );
  await expect.poll(drawnWidth).toBe(600);

  host.querySelector<HTMLElement>('[data-testid="box"]')!.style.width = '300px';
  await expect.poll(drawnWidth).toBe(300);

  host.querySelector<HTMLElement>('[data-testid="box"]')!.style.width = '700px';
  await expect.poll(drawnWidth).toBe(700);
});
