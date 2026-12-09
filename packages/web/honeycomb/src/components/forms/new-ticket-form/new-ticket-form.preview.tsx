import type { ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { useNewTicketForm } from '../../../fixtures/use-new-ticket-form';
import { NewTicketForm } from './new-ticket-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/NewTicketForm';

const states = ['empty', 'filled', 'invalid', 'couldn’t send', 'sending', 'from an error'] as const;
const sheet = {
  display: 'flex',
  flexDirection: 'column',
  width: '30.75rem',
  height: '36rem',
} as const;

function Held({ state }: { state: (typeof states)[number] }): ReactElement {
  const form = useNewTicketForm({
    filled: state === 'filled' || state === 'couldn’t send' || state === 'sending',
    checked: state === 'invalid',
    fails: state === 'couldn’t send',
    busy: state === 'sending',
    fromError: state === 'from an error',
    onCancel: () => {},
    onSent: () => {},
  });
  return <NewTicketForm {...form} />;
}

/**
 * Figma's NewTicketForm at the size of the sheet. The help under Priority follows the choice;
 * `from an error` adds where the person was, which they can clear.
 */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'empty' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={sheet}>
        <Held key={values.state} state={values.state} />
      </div>
    </div>
  ),
});
