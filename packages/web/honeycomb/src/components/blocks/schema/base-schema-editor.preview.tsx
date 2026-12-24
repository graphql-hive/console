import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { baseSchema, baseSchemaSdl } from '../../../fixtures/base-schema';
import { BaseSchemaEditor } from './base-schema-editor';

export const nav: NavPath = 'Blocks/BaseSchemaEditor';

const states = ['saved', 'unsaved', 'syntax error', 'read only', 'loading'] as const;
const frame = { width: 760, padding: 24 } as const;

function Held({ state }: { state: (typeof states)[number] }): ReactElement {
  const [value, setValue] = useState(
    state === 'unsaved'
      ? baseSchemaSdl.unsaved
      : state === 'syntax error'
        ? baseSchemaSdl.syntaxError
        : baseSchemaSdl.saved,
  );
  const dirty = value !== baseSchemaSdl.saved;
  return (
    <div style={frame}>
      <BaseSchemaEditor
        value={value}
        onValueChange={setValue}
        readOnly={state === 'read only'}
        loading={state === 'loading'}
        save={{
          label: baseSchema.save,
          onClick: () => {},
          disabled: !dirty || state === 'syntax error',
        }}
        reset={
          dirty
            ? { label: baseSchema.reset, onClick: () => setValue(baseSchemaSdl.saved) }
            : undefined
        }
        status={
          state === 'syntax error'
            ? baseSchema.status.errors(1)
            : dirty
              ? baseSchema.status.unsaved
              : baseSchema.status.saved
        }
        labels={baseSchema.editor}
      />
    </div>
  );
}

/** Figma's Base schema editor, at the width of Page / Article's column. The status line is held still here. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'saved' },
  }),
  render: ({ state }) => <Held key={state} state={state} />,
});
