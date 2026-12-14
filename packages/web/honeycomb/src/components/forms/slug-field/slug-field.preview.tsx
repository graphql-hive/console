import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { SlugField } from './slug-field';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/SlugField';

function Held({ error, readOnly }: { error: boolean; readOnly: boolean }): ReactElement {
  const [value, setValue] = useState('products');
  return (
    <SlugField
      label="Slug"
      placeholder="my-project"
      help="Letters, numbers and dashes. It goes in the project's URLs."
      error={error ? 'A project already uses products.' : undefined}
      readOnly={readOnly}
      value={value}
      onValueChange={setValue}
    />
  );
}

/** The slug field the create forms and the slug blocks share. */
export const Playground = createPreview({
  controls: defineControls({
    error: { type: 'boolean', default: false },
    readOnly: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.narrow}>
        <Held {...values} />
      </div>
    </div>
  ),
});
