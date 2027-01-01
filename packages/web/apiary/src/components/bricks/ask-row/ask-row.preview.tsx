import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { scope } from '../../../theme/scope';
import { AskRow } from './ask-row';

export const nav: NavPath = 'Bricks/Ask Row';

const frame = { width: 320, padding: 8 } as const;

// The row a list entry turns into before something is lost. Escape does what the first answer does.
export const Playground = createPreview({
  controls: defineControls({
    question: { type: 'text', default: 'Delete compare?' },
    width: { type: 'number', default: 320 },
  }),
  render: ({ question, width }) => (
    <div {...scope} style={{ ...frame, width }}>
      <AskRow
        question={question}
        onCancel={() => {}}
        answers={[
          { label: 'Cancel', onClick: () => {} },
          { label: 'Delete', variant: 'danger', onClick: () => {} },
        ]}
      />
    </div>
  ),
});

// Closing a document with unsaved changes has three answers, which take a second line when the
// question is long.
export const ThreeAnswers = createPreview(() => (
  <div {...scope} style={frame}>
    <AskRow
      question="productPage has unsaved changes"
      onCancel={() => {}}
      answers={[
        { label: 'Cancel', onClick: () => {} },
        { label: 'Discard', onClick: () => {} },
        { label: 'Save and close', variant: 'soft', onClick: () => {} },
      ]}
    />
  </div>
));
