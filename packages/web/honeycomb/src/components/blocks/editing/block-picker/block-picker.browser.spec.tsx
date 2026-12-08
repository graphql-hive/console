import { userEvent } from 'vitest/browser';
import { FixtureBlockPicker } from '../../../../fixtures/dashboard-panels';
import { render } from '../../../../testing/render';

const search = () => document.querySelector<HTMLElement>('[role="combobox"]')!;

describe('BlockPicker', () => {
  it('picks the block the search narrows to with Enter', async () => {
    const onDone = vi.fn();
    render(<FixtureBlockPicker onDone={onDone} />);
    search().focus();
    await userEvent.keyboard('tickets');
    await userEvent.keyboard('{Enter}');
    expect(onDone).toHaveBeenCalledOnce();
    expect(onDone.mock.calls[0]![0]).toMatchObject({ id: 'tickets' });
  });

  it('moves through the list with the arrow keys and keeps the focus in the search', async () => {
    const onDone = vi.fn();
    render(<FixtureBlockPicker onDone={onDone} />);
    search().focus();
    const first = search().getAttribute('aria-activedescendant');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => search().getAttribute('aria-activedescendant')).not.toBe(first);
    expect(document.activeElement).toBe(search());
    await userEvent.keyboard('{ArrowUp}');
    await expect.poll(() => search().getAttribute('aria-activedescendant')).toBe(first);
  });
});
