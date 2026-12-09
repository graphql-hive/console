import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { codeExcerpts } from '../../../fixtures/code';
import { RunSheetBlock, type RunSheetBlockProps } from './run-sheet-block';
import { blockPreviewStyles } from '../../blocks/block/block.preview.css';

export const nav: NavPath = 'Patterns/RunSheetBlock';

// Holds open and closed, as the app would.
function Held({
  toggle: initial,
  ...block
}: Omit<RunSheetBlockProps, 'onToggleChange'>): ReactElement {
  const [toggle, setToggle] = useState(initial);
  return <RunSheetBlock {...block} toggle={toggle} onToggleChange={setToggle} />;
}

export const Playground = createPreview({
  controls: defineControls({
    label: { type: 'text', default: 'Query' },
    toggle: { type: 'radio', options: ['none', 'closed', 'open'], default: 'none' },
    code: {
      type: 'radio',
      options: ['type', 'operation', 'variables', 'response', 'longLines'],
      default: 'operation',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.m}>
        <Held
          key={`${values.toggle} ${values.code}`}
          label={values.label}
          toggle={values.toggle}
          {...codeExcerpts[values.code]}
        />
      </div>
    </div>
  ),
});

/** Open code is at most 206 tall and scrolls: a response of 40 members. */
export const LongCode = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.width.m}>
      <Held label="Response · 200 · 142 ms" toggle="open" {...codeExcerpts.longResponse} />
    </div>
  </div>
));
