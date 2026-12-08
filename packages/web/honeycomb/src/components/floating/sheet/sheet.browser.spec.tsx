import { useState, type ReactNode } from 'react';
import { userEvent } from 'vitest/browser';
import { sheetLabels } from '../../../fixtures/labels';
import { render } from '../../../testing/render';
import { Field } from '../../forms/field/field';
import { Button } from '../../primitives/button/button';
import { Input } from '../../primitives/input/input';
import { Sheet } from './sheet';

function Opener({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Sheet open={open} onOpenChange={setOpen} title="Details" labels={sheetLabels}>
        {children}
      </Sheet>
    </>
  );
}

const opener = () =>
  [...document.querySelectorAll('button')].find(button => button.textContent === 'Open')!;

describe('Sheet', () => {
  it('puts the focus in the first field of a form, and back on what opened it on Escape', async () => {
    render(
      <Opener>
        <Field label="Name">
          <Input />
        </Field>
      </Opener>,
    );
    await userEvent.click(opener());
    await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener());
  });

  it('puts the focus on the close button when there is no field', async () => {
    render(<Opener>Nothing to fill in.</Opener>);
    await userEvent.click(opener());
    await expect
      .poll(() => document.activeElement?.getAttribute('aria-label'))
      .toBe(sheetLabels.close);
  });
});
