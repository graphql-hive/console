import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '../button/button';
import { Text } from '../text/text';
import type { Feedback, FeedbackFormProps } from './feedback-form';
import { FeedbackPanel } from './feedback-panel';
import * as foundations from '../foundations/foundations.css';
import * as preview from './feedback-panel.preview.css';

export const nav: NavPath = 'Navigation/FeedbackPanel';

type StageProps = {
  hosting: 'cloud' | 'self-hosted' | 'self-hosted, offline';
  sending: 'works' | 'fails' | 'never finishes';
};

function Stage({ hosting, sending }: StageProps) {
  const [status, setStatus] = useState<FeedbackFormProps['status']>('idle');
  const [last, setLast] = useState('Nothing sent yet.');
  const send = (feedback: Feedback) => {
    setStatus('sending');
    if (sending === 'never finishes') {
      return;
    }
    setTimeout(() => {
      setStatus(sending === 'fails' ? 'error' : 'sent');
      if (sending === 'works') {
        setLast(`Sent: ${JSON.stringify(feedback)}`);
      }
    }, 900);
  };

  return (
    <div className={`${foundations.page} ${preview.stage}`}>
      <div className={preview.end}>
        <FeedbackPanel
          trigger={<Button iconOnly variant="ghost" size="sm" icon="megaphone" label="Feedback" />}
          defaultOpen
          onOpenChange={open => {
            if (!open && status === 'sent') {
              setStatus('idle');
            }
          }}
          status={status}
          onSend={send}
          onSendMore={() => setStatus('idle')}
          replyTo="sam@example.com"
          selfHosted={hosting !== 'cloud'}
          offline={hosting === 'self-hosted, offline'}
          issues={{ href: '#issues' }}
        />
      </div>
      <Text tone="tertiary">{last}</Text>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    hosting: {
      type: 'radio',
      options: ['cloud', 'self-hosted', 'self-hosted, offline'],
      default: 'cloud',
    },
    sending: {
      type: 'radio',
      options: ['works', 'fails', 'never finishes'],
      default: 'works',
    },
  }),
  render: values => (
    <Stage key={values.hosting} hosting={values.hosting} sending={values.sending} />
  ),
});
