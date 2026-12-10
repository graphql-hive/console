import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  chosenChannels,
  schemaNotifications,
  usableChannels,
} from '../../../fixtures/schema-notifications';
import { SchemaNotificationsForm } from './schema-notifications-form';
import { createProjectPreviewStyles } from '../create-project-form/create-project-form.preview.css';

export const nav: NavPath = 'Forms/SchemaNotificationsForm';

const states = ['channels', 'empty', 'busy', 'failed'] as const;

function Held({ state }: { state: (typeof states)[number] }): ReactElement {
  const [value, setValue] = useState<string[]>(chosenChannels);
  return (
    <div className={createProjectPreviewStyles.form}>
      <SchemaNotificationsForm
        channels={state === 'empty' ? [] : usableChannels}
        value={value}
        onValueChange={setValue}
        link={{ label: schemaNotifications.channelsLink, href: '#' }}
        error={state === 'failed' ? schemaNotifications.failedSave : undefined}
        busy={state === 'busy'}
        onCancel={() => {}}
        onSubmit={() => {}}
        labels={schemaNotifications.form}
      />
    </div>
  );
}

/** Figma's SchemaNotificationsForm and its two states, at the width it has under the toolbar. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'channels' },
  }),
  render: ({ state }) => <Held key={state} state={state} />,
});
