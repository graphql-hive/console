import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { contracts, schemaTags } from '../../../fixtures/contracts';
import { TagsField } from './tags-field';
import { createProjectPreviewStyles } from '../create-project-form/create-project-form.preview.css';

export const nav: NavPath = 'Forms/TagsField';

const states = ['empty', 'filled', 'error', 'read only'] as const;
const words = contracts.form;

function Held({ state }: { state: (typeof states)[number] }): ReactElement {
  const [value, setValue] = useState<string[]>(
    state === 'filled' || state === 'read only' ? ['public', 'mobile'] : [],
  );
  return (
    <div className={createProjectPreviewStyles.form}>
      <TagsField
        label={words.included}
        value={value}
        onValueChange={setValue}
        suggestions={schemaTags}
        placeholder={words.placeholder}
        help={words.tagsHelp}
        error={state === 'error' && value.length === 0 ? words.noTags : undefined}
        readOnly={state === 'read only'}
        labels={{ suggestions: words.suggestions, remove: words.remove }}
      />
    </div>
  );
}

/**
 * Figma's tag fields in New contract. Focus the field for the list; type to narrow it, press
 * Enter to add what is typed or highlighted, and Backspace in the empty field to take the last
 * tag back.
 */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'empty' },
  }),
  render: ({ state }) => <Held key={state} state={state} />,
});
