import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Card } from '../../primitives/card/card';
import { Input } from '../../primitives/input/input';
import { Text } from '../../primitives/text/text';
import { Textarea } from '../../primitives/textarea/textarea';
import { Field } from '../field/field';
import { Form } from './form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/Form';

type StageProps = {
  title?: string;
  description?: string;
  requestFails?: boolean;
  actions?: boolean;
};

function Stage({ title, description, requestFails = false, actions = true }: StageProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('https://hooks.example.com/services/T0001');
  const [note, setNote] = useState('');
  const [checked, setChecked] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'failed' | 'sent'>('idle');

  const nameError = checked && !name.trim() ? 'Give the channel a name.' : undefined;
  const urlError = checked && !url.startsWith('https://') ? 'Start with https://' : undefined;

  const submit = () => {
    setChecked(true);
    if (!name.trim() || !url.startsWith('https://')) {
      return;
    }
    setState('sending');
    setTimeout(() => setState(requestFails ? 'failed' : 'sent'), 800);
  };

  const reset = () => {
    setName('');
    setNote('');
    setChecked(false);
    setState('idle');
  };

  return (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.column}>
        <Card variant="panel">
          <Form
            title={title || undefined}
            description={description || undefined}
            error={
              state === 'failed'
                ? 'Couldn’t add the channel. Nothing was saved, so try again.'
                : undefined
            }
            onSubmit={submit}
            actions={
              actions
                ? [
                    { label: 'Cancel', variant: 'secondary', onClick: reset },
                    {
                      label: state === 'sending' ? 'Adding…' : 'Add channel',
                      submit: true,
                      disabled: state === 'sending',
                    },
                  ]
                : undefined
            }
          >
            <Field label="Name" error={nameError}>
              <Input
                value={name}
                placeholder="graph-changes"
                onChange={event => setName(event.target.value)}
              />
            </Field>
            <Field label="Webhook URL" help="Where Hive posts each change." error={urlError}>
              <Input value={url} onChange={event => setUrl(event.target.value)} />
            </Field>
            <Field label="Note" help="Optional. Only members of this organization see it.">
              <Textarea value={note} onChange={event => setNote(event.target.value)} />
            </Field>
          </Form>
        </Card>
        <Text tone="tertiary">
          {state === 'sent' ? `Added ${name}.` : 'Press Enter in a field, or use the button.'}
        </Text>
      </div>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    title: { type: 'text', default: 'Add a channel' },
    description: {
      type: 'text',
      default: 'Hive posts schema changes and failed checks to the channels you add here.',
    },
    requestFails: { type: 'boolean', default: false },
    actions: { type: 'boolean', default: true },
  }),
  render: values => <Stage {...values} />,
});

export const FieldsOnly = createPreview(() => <Stage actions={false} />);

export const RequestFailed = createPreview(() => (
  <Stage
    requestFails
    title="Add a channel"
    description="Fill in a name and press Enter to see the request fail."
  />
));
