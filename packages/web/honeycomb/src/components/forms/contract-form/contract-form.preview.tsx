import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { contracts, schemaTags } from '../../../fixtures/contracts';
import { ContractForm } from './contract-form';

export const nav: NavPath = 'Forms/ContractForm';

const states = ['new', 'errors', 'edit', 'busy', 'failed'] as const;
const words = contracts.form;
const frame = { display: 'flex', width: 492, height: 520, padding: 24 } as const;

function Held({ state }: { state: (typeof states)[number] }): ReactElement {
  const edit = state === 'edit';
  const errors = state === 'errors';
  const [name, setName] = useState(edit || errors ? 'partner' : 'mobile');
  const [included, setIncluded] = useState<string[]>(
    errors ? [] : edit ? ['public', 'partner'] : ['public', 'mobile'],
  );
  const [excluded, setExcluded] = useState<string[]>([]);
  const [remove, setRemove] = useState(true);
  const kind = edit ? words.edit : words.new;
  return (
    <div style={frame}>
      <ContractForm
        name={{
          label: words.name,
          value: name,
          onValueChange: setName,
          help: kind.nameHelp,
          error: errors && name === 'partner' ? words.nameTaken : undefined,
          readOnly: edit,
        }}
        included={{
          label: words.included,
          value: included,
          onValueChange: setIncluded,
          placeholder: words.placeholder,
          help: words.tagsHelp,
          error: errors && included.length + excluded.length === 0 ? words.noTags : undefined,
        }}
        excluded={{
          label: words.excluded,
          value: excluded,
          onValueChange: setExcluded,
          placeholder: words.placeholder,
        }}
        tags={schemaTags}
        removeUnreachable={{
          label: words.removeUnreachable,
          checked: remove,
          onCheckedChange: setRemove,
        }}
        error={state === 'failed' ? words.failed : undefined}
        busy={state === 'busy'}
        labels={{
          cancel: words.cancel,
          submit: kind.submit,
          suggestions: words.suggestions,
          remove: words.remove,
        }}
        onCancel={() => {}}
        onSubmit={() => {}}
      />
    </div>
  );
}

/** Figma's New contract and Edit contract form, at the width it has in the sheet. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'new' },
  }),
  render: ({ state }) => <Held key={state} state={state} />,
});
