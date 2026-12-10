import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { proposal, proposalThreads } from '../../../fixtures/proposals';
import { ReviewThread } from './review-thread';

export const nav: NavPath = 'Patterns/ReviewThread';

const states = ['open', 'new', 'resolved', 'outdated', 'read only'] as const;
const words = proposal.comments;
const frame = { width: '40rem', padding: '1.5rem' } as const;

function Held({ state }: { state: (typeof states)[number] }): ReactElement {
  const [value, setValue] = useState('');
  const [shown, setShown] = useState(false);
  const thread =
    state === 'outdated'
      ? proposalThreads.fullName[0]!
      : proposalThreads.pronouns[state === 'resolved' ? 1 : 0]!;
  return (
    <div style={frame}>
      <ReviewThread
        coordinate={thread.coordinate}
        place={words.place('users')}
        comments={state === 'new' ? [] : thread.comments}
        outdated={thread.outdated}
        resolved={
          state === 'resolved' && !shown
            ? {
                summary: words.resolved(thread.comments.length),
                show: { label: words.show, onClick: () => setShown(true) },
              }
            : undefined
        }
        composer={
          state === 'read only' || state === 'resolved'
            ? undefined
            : state === 'new'
              ? {
                  value,
                  onValueChange: setValue,
                  label: words.start,
                  submit: { label: words.submit, onClick: () => setValue('') },
                  cancel: { label: words.cancel, onClick: () => setValue('') },
                }
              : {
                  value,
                  onValueChange: setValue,
                  label: words.reply,
                  submit: { label: words.reply, onClick: () => setValue('') },
                  resolve: { label: words.resolve, onClick: () => {} },
                }
        }
      />
    </div>
  );
}

/** Figma's ReviewThread and its four states, plus a thread for someone who can't comment. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'open' },
  }),
  render: values => <Held key={values.state} {...values} />,
});
