import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useActiveDescendant, type ActiveDescendantOptions } from './use-active-descendant';

function List(options: ActiveDescendantOptions) {
  const { active, optionId, activeId, onMoveKey } = useActiveDescendant(options);
  return (
    <>
      <input aria-label="Find" aria-activedescendant={activeId} onKeyDown={onMoveKey} />
      {Array.from({ length: options.count }, (_, index) => (
        <div key={index} id={optionId(index)} role="option" aria-selected={index === active}>
          {`Option ${index}`}
        </div>
      ))}
    </>
  );
}

const field = () => screen.getByRole('textbox', { name: 'Find' });
const activeOption = () => screen.queryByRole('option', { selected: true })?.textContent;

describe('useActiveDescendant', () => {
  it('moves with the arrow keys and stops at both ends', () => {
    render(<List count={3} />);
    expect(activeOption()).toBe('Option 0');

    fireEvent.keyDown(field(), { key: 'ArrowUp' });
    expect(activeOption()).toBe('Option 0');

    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    expect(activeOption()).toBe('Option 2');
    expect(field().getAttribute('aria-activedescendant')).toBe(
      screen.getByText('Option 2').getAttribute('id'),
    );
  });

  it('prevents the default of the keys it takes and leaves every other key alone', () => {
    render(<List count={3} />);
    // fireEvent returns false when the default was prevented.
    expect(fireEvent.keyDown(field(), { key: 'ArrowDown' })).toBe(false);
    expect(fireEvent.keyDown(field(), { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(field(), { key: 'End' })).toBe(true);
    expect(activeOption()).toBe('Option 1');
  });

  it('moves with Home and End only when asked to', () => {
    render(<List count={3} homeEnd />);
    fireEvent.keyDown(field(), { key: 'End' });
    expect(activeOption()).toBe('Option 2');
    fireEvent.keyDown(field(), { key: 'Home' });
    expect(activeOption()).toBe('Option 0');
  });

  it('starts where it is told to and stays inside a list that shrinks', () => {
    const { rerender } = render(<List count={4} initial={3} />);
    expect(activeOption()).toBe('Option 3');

    rerender(<List count={2} initial={3} />);
    expect(activeOption()).toBe('Option 1');

    rerender(<List count={0} initial={3} />);
    expect(field().hasAttribute('aria-activedescendant')).toBe(false);
  });
});
