import { useState } from 'react';
import { userEvent } from 'vitest/browser';
import { pageToolbarLabels } from '../../../fixtures/labels';
import { render } from '../../../testing/render';
import { PageToolbar } from './page-toolbar';

const noop = () => undefined;

function Toolbar() {
  const [editing, setEditing] = useState(false);
  return (
    <PageToolbar
      labels={pageToolbarLabels}
      action={{ label: 'New project', onClick: noop }}
      secondaryAction={{ label: 'Edit layout', onClick: () => setEditing(true) }}
      modeActions={
        editing
          ? [
              { label: 'Undo', disabled: true, onClick: noop },
              { label: 'Done', variant: 'soft', onClick: () => setEditing(false) },
            ]
          : undefined
      }
    />
  );
}

const focused = () => document.activeElement?.textContent;

describe('PageToolbar mode actions', () => {
  it('hands the focus to Done going in, and back to the action that started the mode coming out', async () => {
    render(<Toolbar />);
    [...document.querySelectorAll('button')]
      .find(button => button.textContent === 'Edit layout')!
      .focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(focused).toBe('Done');
    await userEvent.keyboard('{Enter}');
    await expect.poll(focused).toBe('Edit layout');
  });
});

function FormToolbar() {
  const [open, setOpen] = useState(false);
  return (
    <PageToolbar
      labels={pageToolbarLabels}
      action={{
        label: 'Create target',
        form: {
          label: 'Create a target',
          open,
          onOpenChange: setOpen,
          content: <input aria-label="Target slug" />,
        },
      }}
    />
  );
}

describe('PageToolbar form', () => {
  it('moves the focus into the form, and back to the action on Escape', async () => {
    render(<FormToolbar />);
    const action = [...document.querySelectorAll('button')].find(
      button => button.textContent === 'Create target',
    )!;
    action.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Target slug');
    expect(action.matches('[aria-expanded="true"], [data-popup-open]')).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect.poll(focused).toBe('Create target');
  });
});
