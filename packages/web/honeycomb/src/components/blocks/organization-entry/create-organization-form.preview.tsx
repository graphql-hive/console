import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  CreateOrganizationState,
  createOrganizationStates,
} from '../../../screens/getting-in/getting-in-blocks';
import { gettingInPreviewStyles } from '../../../screens/getting-in/getting-in.preview.css';

export const nav: NavPath = 'Blocks/CreateOrganizationForm';

/** Figma's CreateOrganizationForm. */
export const Playground = createPreview({
  controls: defineControls({
    run: { type: 'radio', options: ['first', 'extra'], default: 'first' },
    state: { type: 'radio', options: createOrganizationStates, default: 'empty' },
  }),
  render: values => (
    <div className={gettingInPreviewStyles.column.focus}>
      <CreateOrganizationState run={values.run} state={values.state} />
    </div>
  ),
});
