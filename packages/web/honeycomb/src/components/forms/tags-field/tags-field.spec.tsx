import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { TagsField } from './tags-field';

const labels = { suggestions: 'Suggested tags', remove: (tag: string) => `Remove ${tag}` };

function Held({ start = [] as string[], readOnly = false }) {
  const [value, setValue] = useState(start);
  return (
    <TagsField
      label="Tags"
      value={value}
      onValueChange={setValue}
      suggestions={['public', 'internal', 'beta']}
      labels={labels}
      readOnly={readOnly}
    />
  );
}

const added = () => screen.queryAllByRole('listitem').map(item => item.textContent);

describe('TagsField', () => {
  it('moves through the offered tags with the arrows and adds the active one with Enter', () => {
    render(<Held />);
    const input = screen.getByRole('combobox', { name: 'Tags' });
    fireEvent.focus(input);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const active = document.getElementById(input.getAttribute('aria-activedescendant') ?? '');
    expect(active?.textContent).toBe('internal');
    expect(active?.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(added()).toEqual(['internal']);
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
  });

  it('removes the last tag with Backspace in the empty field', () => {
    render(<Held start={['public', 'beta']} />);

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Tags' }), { key: 'Backspace' });

    expect(added()).toEqual(['public']);
  });

  it('keeps its tags when read-only', () => {
    render(<Held start={['public', 'beta']} readOnly />);

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Tags' }), { key: 'Backspace' });

    expect(added()).toEqual(['public', 'beta']);
  });

  it('keeps the focus in the field when a tag is removed with its button', () => {
    render(<Held start={['public', 'beta']} />);
    const remove = screen.getByRole('button', { name: 'Remove beta' });
    remove.focus();

    fireEvent.click(remove);

    expect(added()).toEqual(['public']);
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Tags' }));
  });
});
