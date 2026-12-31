import { useState, type ReactNode } from 'react';
import { userEvent } from 'vitest/browser';
import { Button, Field, Input, LabeledCheckbox } from '@graphql-hive/honeycomb-primitives';
import { sheetLabels } from '../../../fixtures/labels';
import { render } from '../../../testing/render';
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
  it('puts the focus in the first field of a form', async () => {
    render(
      <Opener>
        <Field label="Name">
          <Input />
        </Field>
      </Opener>,
    );
    await userEvent.click(opener());
    await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
  });

  it('skips the hidden input a checkbox is drawn over', async () => {
    render(
      <Opener>
        <LabeledCheckbox label="Notify me" checked={false} onCheckedChange={() => undefined} />
        <Field label="Name">
          <Input />
        </Field>
      </Opener>,
    );
    await userEvent.click(opener());
    await expect.poll(() => (document.activeElement as HTMLInputElement | null)?.type).toBe('text');
  });
});
