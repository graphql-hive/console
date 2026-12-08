import { userEvent } from 'vitest/browser';
import { blockLabels, cardStyleOptions } from '../../../fixtures/labels';
import { pointer } from '../../../testing/pointer';
import { render } from '../../../testing/render';
import { Block } from './block';

const label = blockLabels.edit('Clients');

function Page() {
  return (
    <div style={{ display: 'grid', gap: 200, width: 480 }}>
      <button type="button">Before</button>
      <Block
        label="Clients"
        menu={{
          quiet: true,
          label,
          items: [
            {
              type: 'radio',
              label: blockLabels.cardStyle,
              value: 'open',
              onValueChange: () => undefined,
              options: cardStyleOptions,
            },
          ],
        }}
      >
        <div style={{ height: 120 }}>Content</div>
      </Block>
      <button type="button">Outside</button>
    </div>
  );
}

const pencil = () => document.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!;
const width = () => pencil().closest('[data-quiet]')!.getBoundingClientRect().width;
const shown = () => pencil().getBoundingClientRect().width;
const button = (name: string) =>
  [...document.querySelectorAll('button')].find(element => element.textContent === name)!;
// It waits a beat before it goes, then slides out.
const settled = { timeout: 2000 };

/** Widths of the pencil every frame for `ms`, while `act` runs. */
async function widthsDuring(act: () => Promise<void>, ms = 900): Promise<number[]> {
  const widths: number[] = [];
  const until = performance.now() + ms;
  const sampled = new Promise<void>(done => {
    const sample = () => {
      widths.push(Math.round(width()));
      if (performance.now() < until) {
        requestAnimationFrame(sample);
      } else {
        done();
      }
    };
    sample();
  });
  await act();
  await sampled;
  return widths;
}

describe('Block menu pencil', () => {
  it('shows while the block is hovered, and goes when the pointer leaves', async () => {
    render(<Page />);
    await expect.poll(width).toBe(0);
    await pointer.hover(document.querySelector('section')!);
    await expect.poll(width).toBe(shown());
    await pointer.hover(button('Outside'));
    await expect.poll(width, settled).toBe(0);
  });

  it('shows when the keyboard reaches it', async () => {
    render(<Page />);
    button('Before').focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(pencil());
    await expect.poll(width).toBe(shown());
  });

  it('leaves without coming back when its menu is closed by a click elsewhere', async () => {
    render(<Page />);
    await pointer.hover(document.querySelector('section')!);
    await expect.poll(width).toBe(shown());
    await pointer.click(pencil());
    await expect.poll(() => document.querySelector('[role="menu"]')).not.toBeNull();
    const widths = await widthsDuring(() => pointer.click(button('Outside')));
    const grew = widths.some((now, index) => index > 0 && now > widths[index - 1]!);
    expect(grew, `widths: ${widths.join(' ')}`).toBe(false);
    await expect.poll(width, settled).toBe(0);
  });
});
