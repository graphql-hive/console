import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { notHereErrorId, notHereText } from '../../../fixtures/labels';
import { NotHere } from './not-here';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/NotHere';

type Kind = keyof typeof notHereText;

const kinds = Object.keys(notHereText) as Kind[];

/** Figma's six kinds are one component with different wording, actions and, for a failed request, an error ID. */
export const Playground = createPreview({
  controls: defineControls({ kind: { type: 'radio', options: kinds, default: 'page' } }),
  render: values => (
    <div className={foundationsStyles.page}>
      <NotHere
        title={notHereText[values.kind].title}
        lede={notHereText[values.kind].lede}
        errorId={
          values.kind === 'request failed'
            ? {
                label: notHereErrorId.label,
                value: notHereErrorId.value,
                copyLabel: notHereErrorId.copy,
                onCopy: () => {},
              }
            : undefined
        }
        actions={notHereText[values.kind].actions.map(label => ({ label, onClick: () => {} }))}
      />
    </div>
  ),
});
