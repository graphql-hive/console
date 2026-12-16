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
