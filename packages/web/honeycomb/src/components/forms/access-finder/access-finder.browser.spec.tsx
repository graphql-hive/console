import { useState } from 'react';
import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from '../../../testing/render';
import { AccessFinder } from './access-finder';

function Finder() {
  const [open, setOpen] = useState(false);
  const [project, setProject] = useState('');
  const [typed, setTyped] = useState('');
  return (
    <AccessFinder
      trigger={<button type="button">Add access</button>}
      label="Add access"
      open={open}
      onOpenChange={setOpen}
      search={{
        label: 'Find',
        placeholder: 'Find',
        clearLabel: 'Clear',
        value: typed,
        onValueChange: setTyped,
      }}
      back={project ? { crumb: project, label: 'Back', onClick: () => setProject('') } : undefined}
      list={{
        title: project ? 'Targets' : 'Projects',
        rows: (project ? ['production'] : ['storefront-api', 'docs-site']).map(id => ({
          id,
          label: id,
          opens: true,
        })),
        onRowChoose: project ? undefined : setProject,
        labels: { retry: 'Retry' },
      }}
      labels={{ cancel: 'Cancel' }}
    />
  );
}

const focused = () => document.activeElement;
const inSearch = () => focused()?.getAttribute('placeholder');

test('the keyboard goes from the search into the list and on to the next step', async () => {
  render(<Finder />);
  document.querySelector('button')!.focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(inSearch).toBe('Find');

  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(() => focused()?.getAttribute('role')).toBe('listbox');

  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(() => document.querySelector('[role=option]')?.textContent).toBe('production');
  await expect.poll(inSearch).toBe('Find');
});
