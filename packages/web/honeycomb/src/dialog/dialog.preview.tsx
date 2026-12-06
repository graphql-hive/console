import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '../button/button';
import { Dialog } from './dialog';
import { foundationsStyles } from '../foundations/foundations.css';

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
