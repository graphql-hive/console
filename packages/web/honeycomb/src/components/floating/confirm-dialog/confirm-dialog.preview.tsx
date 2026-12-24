import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { ConfirmDialog } from './confirm-dialog';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Floating/ConfirmDialog';

type StageProps = { title: string; body: string; confirm: string };

function Stage({ title, body, confirm }: StageProps) {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);

  return (
    <div className={foundationsStyles.page}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open the dialog
      </Button>
      <ConfirmDialog
        open={open}
        title={title}
        labels={{ cancel: 'Cancel', confirm }}
        onCancel={close}
        onConfirm={close}
      >
        {body}
      </ConfirmDialog>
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
  }),
  render: values => <Stage {...values} />,
});
