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
        rows: (project ? ['production'] : ['graphql-hive', 'docs-site']).map(id => ({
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
const settled = () => new Promise(resolve => setTimeout(resolve, 300));

test('the keyboard goes from the search into the list, on to the next step, and back out', async () => {
  render(<Finder />);
  const trigger = document.querySelector('button')!;
  trigger.focus();
  await userEvent.keyboard('{Enter}');
  await settled();
  expect(focused()?.getAttribute('placeholder')).toBe('Find');

  await userEvent.keyboard('{ArrowDown}');
  expect(focused()?.getAttribute('role')).toBe('listbox');

  await userEvent.keyboard('{ArrowRight}');
  await settled();
  expect(document.querySelector('[role=option]')?.textContent).toBe('production');
  expect(focused()?.getAttribute('placeholder')).toBe('Find');

  await userEvent.keyboard('{Escape}');
  await settled();
  expect(focused()).toBe(trigger);
});
