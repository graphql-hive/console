import { createPreview, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { toastLabels } from '../../../fixtures/labels';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { ToastProvider, useToast, type ToastOptions } from './toast';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Floating/Toast';

const description = 'acme now pays with the card ending 4444, starting with the next invoice.';

function Show({ label, toast }: { label: string; toast: ToastOptions }) {
  const toasts = useToast();
  return <Button onClick={() => toasts.add(toast)}>{label}</Button>;
}

export const Tones = createPreview(() => (
  <ToastProvider labels={toastLabels}>
    <div className={foundationsStyles.page}>
      <Row gap={2}>
        <Show
          label="Success"
          toast={{ tone: 'success', title: 'Payment method updated', description }}
        />
        <Show
          label="Danger"
          toast={{
            tone: 'danger',
            title: 'Payment method not updated',
            description: 'The card was declined. Try another card.',
          }}
        />
        <Show
          label="Neutral"
          toast={{ tone: 'neutral', title: 'Export started', description: 'We email it to you.' }}
        />
      </Row>
    </div>
  </ToastProvider>
));

export const Content = createPreview(() => (
  <ToastProvider labels={toastLabels}>
    <div className={foundationsStyles.page}>
      <Stack gap={2}>
        <Row gap={2}>
          <Show label="Title only" toast={{ tone: 'success', title: 'Link copied' }} />
          <Show
            label="With an action"
            toast={{
              tone: 'success',
              title: 'Target deleted',
              description: 'staging and its history are gone.',
              action: { label: 'Undo', onClick: () => {} },
            }}
          />
          <Show
            label="Not dismissible"
            toast={{ tone: 'neutral', title: 'Saving', dismissible: false }}
          />
        </Row>
        <Row gap={2}>
          <Show
            label="Long"
            toast={{
              tone: 'danger',
              title: 'The schema could not be published to production because composition failed',
              description:
                'Three subgraphs disagree about the type of Product.price, and one of them marks the field as external without a matching definition anywhere in the supergraph.',
              action: { label: 'View errors', onClick: () => {} },
            }}
          />
          <Show label="Stays 30s" toast={{ title: 'Stays for 30 seconds', timeout: 30_000 }} />
        </Row>
      </Stack>
    </div>
  </ToastProvider>
));
