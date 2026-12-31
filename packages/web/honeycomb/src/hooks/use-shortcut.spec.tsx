import { fireEvent, render } from '@testing-library/react';
import { useShortcut } from './use-shortcut';

function Page({ onKey }: { onKey: () => void }) {
  useShortcut(['G'], onKey);
  return (
    <>
      <input aria-label="Name" />
      <button type="button" onKeyDown={event => event.preventDefault()}>
        Menu
      </button>
    </>
  );
}

describe('useShortcut', () => {
  it('runs for a plain key pressed on the page', () => {
    const onKey = vi.fn();
    render(<Page onKey={onKey} />);

    fireEvent.keyDown(document.body, { key: 'g' });

    expect(onKey).toHaveBeenCalledOnce();
  });

  it('stands down while typing, on a held key, and when what has focus used the key', () => {
    const onKey = vi.fn();
    const { getByRole } = render(<Page onKey={onKey} />);

    fireEvent.keyDown(getByRole('textbox'), { key: 'g' });
    fireEvent.keyDown(document.body, { key: 'g', repeat: true });
    fireEvent.keyDown(getByRole('button'), { key: 'g' });

    expect(onKey).not.toHaveBeenCalled();
  });
});
