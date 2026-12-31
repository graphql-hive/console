import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { organizationSettings } from '../../../fixtures/organization-settings';
import { ConfirmForm } from './confirm-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/ConfirmForm';

const text = organizationSettings.general.delete;

function Held({ typed: startTyped, error }: { typed: boolean; error: boolean }): ReactElement {
  const [typed, setTyped] = useState(startTyped ? organizationSettings.organization : '');
  return (
    <ConfirmForm
      title={text.title}
      description={text.body}
      confirm={{
        label: text.confirm,
        value: typed,
        onValueChange: setTyped,
        expected: organizationSettings.organization,
      }}
      error={error ? 'Couldn’t delete the organization. Try again.' : undefined}
      labels={{ cancel: organizationSettings.cancel, submit: text.submit }}
      onCancel={() => {}}
      onSubmit={() => {}}
    />
  );
}

/** Figma's Delete organization dialog form. The button works once the slug is typed. */
export const Playground = createPreview({
  controls: defineControls({
    typed: { type: 'boolean', default: false },
    /** Not drawn in Figma. */
    error: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={{ width: '23.75rem' }}>
        <Held key={String(values.typed)} {...values} />
      </div>
    </div>
  ),
});
