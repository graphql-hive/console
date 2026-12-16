import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Field } from '../field/field';
import { Select } from './select';

const options = [{ value: 'viewer', label: 'Viewer' }];

describe('Select', () => {
  it("is marked invalid and described by the Field's error", () => {
    render(
      <Field label="Role" error="Pick a role.">
        <Select aria-label="Role" options={options} onValueChange={() => undefined} />
      </Field>,
    );

    const button = screen.getByRole('button', { name: 'Role' });
    expect(button.getAttribute('aria-invalid')).toBe('true');
    expect(
      document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent,
    ).toBe('Pick a role.');
  });

  it("is described by the Field's help line, and not marked invalid", () => {
    render(
      <Field label="Role" help="What the member can do.">
        <Select aria-label="Role" options={options} onValueChange={() => undefined} />
      </Field>,
    );

    const button = screen.getByRole('button', { name: 'Role' });
    expect(button.hasAttribute('aria-invalid')).toBe(false);
    expect(
      document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent,
    ).toBe('What the member can do.');
  });
});
