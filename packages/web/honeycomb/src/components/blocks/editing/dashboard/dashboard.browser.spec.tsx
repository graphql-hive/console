import { useState } from 'react';
import { userEvent } from 'vitest/browser';
import { dashboardLabels } from '../../../../fixtures/labels';
import { pointer } from '../../../../testing/pointer';
import { render } from '../../../../testing/render';
import { Dashboard, type DashboardBlock } from './dashboard';

const start: DashboardBlock[] = ['a', 'b', 'c', 'd'].map(id => ({
  id,
  name: id.toUpperCase(),
  size: 's',
  content: <div style={{ height: 120 }}>{id}</div>,
}));

function Board({ onMove }: { onMove?: (id: string, index: number) => void }) {
  const [blocks, setBlocks] = useState(start);
  return (
    <Dashboard
      labels={dashboardLabels}
      editing
      blocks={blocks}
      onMove={(id, index) => {
        onMove?.(id, index);
        const moved = blocks.find(block => block.id === id)!;
        const rest = blocks.filter(block => block.id !== id);
        setBlocks([...rest.slice(0, index), moved, ...rest.slice(index)]);
      }}
    />
  );
}

const order = () =>
  [...document.querySelectorAll<HTMLElement>('[data-block]')].map(cell => cell.dataset.block);
const grip = (name: string) =>
  document.querySelector<HTMLElement>(`button[aria-label="${dashboardLabels.move(name)}"]`)!;
const cell = (id: string) => document.querySelector<HTMLElement>(`[data-block="${id}"]`)!;

describe('Dashboard', () => {
  it('drops a block in the place under the pointer, as the others make room on the way', async () => {
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    await pointer.drag(grip('A'), cell('b'), cell('d'));
    await expect.poll(order).toEqual(['b', 'c', 'd', 'a']);
    expect(onMove).toHaveBeenCalledOnce();
  });

  it('puts the block back when Escape is pressed mid-drag', async () => {
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    await pointer.press(grip('A'));
    await pointer.hover(cell('c'));
    await userEvent.keyboard('{Escape}');
    await pointer.release(cell('c'));
    expect(onMove).not.toHaveBeenCalled();
    expect(order()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('moves nothing on a press without a drag', async () => {
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    await pointer.click(grip('B'));
    expect(onMove).not.toHaveBeenCalled();
  });

  it('moves the focused block with the arrow keys, keeps the focus on it and says where it is', async () => {
    render(<Board />);
    grip('B').focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(order).toEqual(['a', 'c', 'b', 'd']);
    expect(document.activeElement).toBe(grip('B'));
    await expect.poll(() => document.body.textContent).toContain(dashboardLabels.moved('B', 3, 4));
  });
});
