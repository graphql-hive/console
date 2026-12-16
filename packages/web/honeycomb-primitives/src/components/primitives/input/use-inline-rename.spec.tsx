import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useInlineRename } from './use-inline-rename';

function Name({ onDone }: { onDone: (name: string | undefined) => void }) {
  return <input aria-label="Name" defaultValue="  On-call  " {...useInlineRename(onDone)} />;
}

describe('useInlineRename', () => {
  it('finishes once with the trimmed text when Enter is followed by the blur', () => {
    const onDone = vi.fn();
    render(<Name onDone={onDone} />);
    const input = screen.getByRole('textbox', { name: 'Name' });

    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);

    expect(onDone).toHaveBeenCalledOnce();
    expect(onDone).toHaveBeenCalledWith('On-call');
  });

  it('gives the edit up on Escape, and the blur after it keeps nothing', () => {
    const onDone = vi.fn();
    render(<Name onDone={onDone} />);
    const input = screen.getByRole('textbox', { name: 'Name' });

    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent.blur(input);

    expect(onDone).toHaveBeenCalledOnce();
    expect(onDone).toHaveBeenCalledWith(undefined);
  });
});
