import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { feedbackFormLabels, feedbackTitle } from '../../../fixtures/labels';
import { Button } from '../../primitives/button/button';
import { Text } from '../../primitives/text/text';
import type { Feedback, FeedbackFormProps } from './feedback-form';
import { FeedbackPanel } from './feedback-panel';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { feedbackPanelPreviewStyles } from './feedback-panel.preview.css';

export const nav: NavPath = 'Navigation/FeedbackPanel';

type StageProps = {
  hosting: 'cloud' | 'self-hosted';
  sending: 'works' | 'fails' | 'never finishes';
  publicIssue: boolean;
};

const newIssue = ({ kind, message }: Pick<Feedback, 'kind' | 'message'>) =>
  `https://example.com/issues/new?${new URLSearchParams({ labels: kind, body: message })}`;

function Stage({ hosting, sending, publicIssue }: StageProps) {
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
    <div className={`${foundationsStyles.page} ${feedbackPanelPreviewStyles.stage}`}>
      <div className={feedbackPanelPreviewStyles.end}>
        <FeedbackPanel
          title={feedbackTitle}
          labels={feedbackFormLabels}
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
          selfHosted={hosting === 'self-hosted'}
          issues={{ href: '#issues' }}
          publicIssueHref={publicIssue ? newIssue : undefined}
        />
      </div>
      <Text tone="tertiary">{last}</Text>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    hosting: { type: 'radio', options: ['cloud', 'self-hosted'], default: 'cloud' },
    sending: {
      type: 'radio',
      options: ['works', 'fails', 'never finishes'],
      default: 'works',
    },
    publicIssue: { type: 'boolean', default: true },
  }),
  render: values => (
    <Stage
      key={values.hosting}
      hosting={values.hosting}
      sending={values.sending}
      publicIssue={values.publicIssue}
    />
  ),
});
