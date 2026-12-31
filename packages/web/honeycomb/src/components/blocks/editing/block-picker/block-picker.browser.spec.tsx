import { userEvent } from 'vitest/browser';
import { FixtureBlockPicker } from '../../../../fixtures/dashboard-panels';
import { render } from '../../../../testing/render';

const search = () => document.querySelector<HTMLElement>('[role="combobox"]')!;

describe('BlockPicker', () => {
  it('moves through the list with the arrow keys, keeps the focus in the search and picks with Enter', async () => {
    const onDone = vi.fn();
    render(<FixtureBlockPicker onDone={onDone} />);
    search().focus();
    const first = search().getAttribute('aria-activedescendant');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => search().getAttribute('aria-activedescendant')).not.toBe(first);
    expect(document.activeElement).toBe(search());
    await userEvent.keyboard('{ArrowUp}');
    await expect.poll(() => search().getAttribute('aria-activedescendant')).toBe(first);
    await userEvent.keyboard('{Enter}');
    expect(onDone).toHaveBeenCalledOnce();
  });
});
