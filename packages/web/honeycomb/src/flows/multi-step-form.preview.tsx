import { useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { ToastProvider, useToast } from '../components/floating/toast/toast';
import { toastLabels } from '../fixtures/labels';
import { membership } from '../fixtures/membership';
import { RoleSheet } from '../screens/organization/membership/membership-state';
import { foundationsStyles } from '../foundations/foundations.css';

export const nav: NavPath = 'Flows/MultiStepForm';

function NewRole(): ReactElement {
  const toasts = useToast();
  const [open, setOpen] = useState(false);

  return (
    <div className={foundationsStyles.page}>
      <div>
        <Button onClick={() => setOpen(true)}>{membership.newRole}</Button>
      </div>
      <RoleSheet
        open={open}
        onOpenChange={setOpen}
        onSaved={message => {
          setOpen(false);
          toasts.add({ tone: 'success', title: message });
        }}
      />
    </div>
  );
}

export const CreateARole = createPreview(() => (
  <ToastProvider labels={toastLabels}>
    <NewRole />
  </ToastProvider>
));
