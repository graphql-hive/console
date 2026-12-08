import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Field } from '../../forms/field/field';
import { Form } from '../../forms/form/form';
import { Button } from '../../primitives/button/button';
import { Input } from '../../primitives/input/input';
import { Dialog } from './dialog';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Floating/Dialog';

type StageProps = { title: string; body: string; confirm: string; danger: boolean; alert: boolean };

function Stage({ title, body, confirm, danger, alert }: StageProps) {
  const [open, setOpen] = useState(true);

  return (
    <div className={foundationsStyles.page}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open the dialog
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        alert={alert}
        title={title}
        actions={[
          { label: 'Cancel', variant: 'secondary', onClick: () => setOpen(false) },
          { label: confirm, variant: danger ? 'danger' : 'primary', onClick: () => setOpen(false) },
        ]}
      >
        {body}
      </Dialog>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    title: { type: 'text', default: 'Delete On-call?' },
    body: {
      type: 'text',
      default: 'This also removes its 3 pins. The pages themselves are not affected.',
    },
    confirm: { type: 'text', default: 'Delete group' },
    danger: { type: 'boolean', default: true },
    alert: { type: 'boolean', default: true },
  }),
  render: values => <Stage {...values} />,
});

function FormStage({ requestFails }: { requestFails: boolean }) {
  const [open, setOpen] = useState(true);
  const [name, setName] = useState('');
  const [checked, setChecked] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');

  const close = () => {
    setOpen(false);
    setName('');
    setChecked(false);
    setState('idle');
  };

  const submit = () => {
    setChecked(true);
    if (!name.trim()) {
      return;
    }
    setState('sending');
    setTimeout(() => (requestFails ? setState('failed') : close()), 800);
  };

  return (
    <div className={foundationsStyles.page}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        New group
      </Button>
      <Dialog
        open={open}
        onOpenChange={next => (next ? setOpen(true) : close())}
        title="New pin group"
        content={
          <Form
            error={state === 'failed' ? 'Couldn’t create the group. Nothing was saved.' : undefined}
            onSubmit={submit}
            actions={[
              { label: 'Cancel', variant: 'secondary', onClick: close },
              {
                label: state === 'sending' ? 'Creating…' : 'Create group',
                submit: true,
                disabled: state === 'sending',
              },
            ]}
          >
            <Field
              label="Name"
              help="Shown over its pins in the Navigator."
              error={checked && !name.trim() ? 'Give the group a name.' : undefined}
            >
              <Input
                value={name}
                placeholder="On-call"
                onChange={event => setName(event.target.value)}
              />
            </Field>
          </Form>
        }
      >
        Groups keep related pins together. You can move pins between groups later.
      </Dialog>
    </div>
  );
}

export const WithForm = createPreview({
  controls: defineControls({ requestFails: { type: 'boolean', default: false } }),
  render: values => <FormStage {...values} />,
});
