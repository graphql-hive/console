import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { codeExcerpts } from '../../../fixtures/code';
import { CodeExcerpt } from './code-excerpt';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/CodeExcerpt';

export const Playground = createPreview({
  controls: defineControls({
    code: {
      type: 'radio',
      options: ['type', 'operation', 'variables', 'response', 'longLines'],
      default: 'type',
    },
    width: { type: 'radio', options: ['s', 'm'], default: 'm' },
    lineNumbers: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width[values.width]}>
        <CodeExcerpt
          key={`${values.code} ${values.lineNumbers}`}
          {...codeExcerpts[values.code]}
          lineNumbers={values.lineNumbers}
        />
      </div>
    </div>
  ),
});
