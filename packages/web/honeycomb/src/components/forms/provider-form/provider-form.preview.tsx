import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { organizationSettings, providerValues } from '../../../fixtures/organization-settings';
import { ProviderForm } from './provider-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/ProviderForm';

const text = organizationSettings.singleSignOn.form;
const sheet = {
  display: 'flex',
  flexDirection: 'column',
  width: '30.75rem',
  height: '36rem',
} as const;

function Held({ filled, error }: { filled: boolean; error: boolean }): ReactElement {
  const [values, setValues] = useState(
    filled
      ? { ...providerValues, clientSecret: '' }
      : {
          metadata: '',
          authorization: '',
          token: '',
          userinfo: '',
          clientId: '',
          clientSecret: '',
        },
  );
  const field = (key: keyof typeof values, placeholder?: string) => ({
    label: text[key],
    value: values[key],
    placeholder,
    onValueChange: (value: string) => setValues(now => ({ ...now, [key]: value })),
  });
  return (
    <ProviderForm
      metadata={{ ...field('metadata', providerValues.metadata), help: text.metadataHelp }}
      authorization={field('authorization', providerValues.authorization)}
      token={field('token', providerValues.token)}
      userinfo={field('userinfo', providerValues.userinfo)}
      clientId={field('clientId', text.clientId)}
      clientSecret={field('clientSecret', text.clientSecret)}
      error={error ? text.failed : undefined}
      labels={{
        cancel: organizationSettings.cancel,
        submit: filled ? text.edit.submit : text.connect.submit,
      }}
      onCancel={() => {}}
      onSubmit={() => {}}
    />
  );
}

/**
 * Figma's Connect a provider form at the size of the sheet. `filled` is Edit provider: the same
 * form with the values in use, and the secret left empty.
 */
export const Playground = createPreview({
  controls: defineControls({
    filled: { type: 'boolean', default: false },
    /** Not drawn in Figma. */
    error: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={sheet}>
        <Held key={String(values.filled)} {...values} />
      </div>
    </div>
  ),
});
