import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { compositionTargets } from '../../../fixtures/composition';
import { CompositionErrors } from './composition-errors';

export const nav: NavPath = 'Data/CompositionErrors';

const errors = compositionTargets['many targets'][0]!.errors ?? [];

/** Figma's CompositionErrorRow, ErrorLocationRow and CompositionErrorDetail as one list. */
export const Playground = createPreview({
  controls: defineControls({
    errors: { type: 'radio', options: ['one', 'two'], default: 'one' },
    detail: { type: 'boolean', default: true },
  }),
  render: values => (
    <div style={{ width: 692 }}>
      <CompositionErrors
        label="Composition errors"
        errors={errors
          .slice(0, values.errors === 'one' ? 1 : 2)
          .map(error => (values.detail ? error : { message: error.message, code: error.code }))}
      />
    </div>
  ),
});
