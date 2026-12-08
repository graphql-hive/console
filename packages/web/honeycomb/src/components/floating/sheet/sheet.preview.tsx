import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { sheetLabels } from '../../../fixtures/labels';
import { operationDetails, operationDetailsEdge } from '../../../fixtures/operation-details';
import { Field } from '../../forms/field/field';
import { Stack } from '../../layouts/stack/stack';
import { Button } from '../../primitives/button/button';
import { Facts } from '../../primitives/facts/facts';
import { Input } from '../../primitives/input/input';
import { Sheet } from './sheet';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Floating/Sheet';

const first = operationDetails[0]!;

type StageProps = { title: string; description: string; actions: boolean };

function Stage({ title, description, actions }: StageProps): ReactElement {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);
  return (
    <div className={foundationsStyles.page}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open the sheet
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description || undefined}
        labels={sheetLabels}
        actions={
          actions
            ? [
                { label: 'Cancel', variant: 'secondary', onClick: close },
                { label: 'Save', variant: 'primary', onClick: close },
              ]
            : undefined
        }
      >
        <Facts items={first.facts} />
      </Sheet>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    title: { type: 'text', default: 'Operation details' },
    description: {
      type: 'text',
      default: 'What this operation asked for and how it ran over the last 7 days.',
    },
    actions: { type: 'boolean', default: false },
  }),
  render: values => <Stage {...values} />,
});

function Rows(): ReactElement {
  const [open, setOpen] = useState<string>();
  const [last, setLast] = useState(first.name);
  const shown = operationDetails.find(operation => operation.name === (open ?? last)) ?? first;
  return (
    <div className={foundationsStyles.page}>
      <Stack gap={1}>
        {operationDetails.map(operation => (
          <Button
            key={operation.name}
            variant="ghost"
            onClick={() => {
              setLast(operation.name);
              setOpen(operation.name);
            }}
          >
            {operation.name}
          </Button>
        ))}
      </Stack>
      <Sheet
        open={open !== undefined}
        onOpenChange={next => (next ? undefined : setOpen(undefined))}
        title={shown.name}
        labels={sheetLabels}
      >
        <Facts items={shown.facts} />
      </Sheet>
    </div>
  );
}

/** The details of a row. Closing the sheet puts the focus back on the row that opened it. */
export const RowDetails = createPreview(() => <Rows />);

function FormStage(): ReactElement {
  const [open, setOpen] = useState(true);
  const [name, setName] = useState('');
  const close = () => setOpen(false);
  return (
    <div className={foundationsStyles.page}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        New access token
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="New access token"
        description="A token lets a tool act for this organization. It is shown once, so copy it before closing."
        labels={sheetLabels}
        actions={[
          { label: 'Cancel', variant: 'secondary', onClick: close },
          {
            label: 'Create token',
            variant: 'primary',
            disabled: name.trim() === '',
            onClick: close,
          },
        ]}
      >
        <Field label="Name" help="Where the token is used, such as ci-publish.">
          <Input value={name} onChange={event => setName(event.target.value)} />
        </Field>
      </Sheet>
    </div>
  );
}

/** A form with its buttons under it. */
export const WithAForm = createPreview(() => <FormStage />);

function EdgeStage(): ReactElement {
  const [open, setOpen] = useState(true);
  return (
    <div className={foundationsStyles.page}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open the sheet
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={operationDetailsEdge.name}
        labels={sheetLabels}
      >
        <Facts items={operationDetailsEdge.facts} />
        <Facts items={operationDetailsEdge.facts} />
        <Facts items={operationDetailsEdge.facts} />
      </Sheet>
    </div>
  );
}

/** A long title wraps beside the close button, and content taller than the window scrolls. */
export const EdgeContent = createPreview(() => <EdgeStage />);
