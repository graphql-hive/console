import { useState } from 'react';
import { themes as allThemes } from '@graphql-hive/design-tokens';
import {
  Field,
  Form,
  Input,
  SegmentedControl,
  Select,
  SettingRow,
} from '@graphql-hive/honeycomb-primitives';
import { useAppPick } from '../../../state';
import type {
  LabAppearance,
  LabTheme,
  OpenDocumentsMode,
  RequestSettings,
  SubscriptionProtocol,
} from '../../../store';
import type { LabBarLabels } from './lab-bar.labels';

/**
 * A setting in Lab settings. `get` is Use GET for queries; `documents` is whether the open
 * documents show as tabs or in a list.
 */
export type LabSetting = 'credentials' | 'timeout' | 'get' | 'documents' | 'subscriptions';

export const SUBSCRIPTION_PROTOCOLS: readonly SubscriptionProtocol[] = [
  'sse',
  'graphql-sse',
  'ws',
  'legacy-ws',
];

/** The themes a `themes` prop offers: every one for `true`, none when it is left out. */
export const offeredThemes = (
  themes: boolean | readonly LabTheme[] | undefined,
): readonly LabTheme[] => (themes === true ? allThemes : themes || []);

const wholeSeconds = (text: string) => {
  const seconds = Number(text);
  return text.trim() !== '' && Number.isInteger(seconds) && seconds >= 0 ? seconds : undefined;
};

/**
 * Lab settings: what a person keeps for themselves, in this browser. Each one applies as it
 * changes. `themes` adds Appearance at the top, and Theme over it when there is more than one to
 * pick from; `fields` are the request settings shown.
 */
export const LabSettingsForm = ({
  labels,
  themes = [],
  fields,
  protocols,
}: {
  labels: LabBarLabels;
  themes?: readonly LabTheme[];
  fields: readonly LabSetting[];
  protocols: readonly SubscriptionProtocol[];
}) => {
  const {
    credentials,
    timeoutSeconds,
    useGetForQueries,
    subscriptionProtocol,
    setRequestSettings: save,
    openDocuments,
    setOpenDocuments,
    theme,
    appearance,
    setThemeSettings,
  } = useAppPick(
    'credentials',
    'timeoutSeconds',
    'useGetForQueries',
    'subscriptionProtocol',
    'setRequestSettings',
    'openDocuments',
    'setOpenDocuments',
    'theme',
    'appearance',
    'setThemeSettings',
  );

  // What is typed, which can be on its way to a number. Only a whole number of seconds is saved.
  const [timeoutText, setTimeoutText] = useState(String(timeoutSeconds));

  const protocolNames: Record<SubscriptionProtocol, string> = {
    sse: labels.protocolSse,
    'graphql-sse': labels.protocolGraphqlSse,
    ws: labels.protocolWs,
    'legacy-ws': labels.protocolLegacyWs,
  };

  const themeNames: Record<LabTheme, string> = {
    hive: labels.themeHive,
    blueprint: labels.themeBlueprint,
    synthwave: labels.themeSynthwave,
    computing: labels.themeComputing,
  };

  return (
    <Form size="sm" title={labels.settings} description={labels.settingsNote} onSubmit={() => {}}>
      {themes.length > 1 ? (
        <Field label={labels.theme}>
          <Select
            aria-label={labels.theme}
            value={theme}
            options={themes.map(value => ({ value, label: themeNames[value] }))}
            onValueChange={value => setThemeSettings({ theme: value as LabTheme })}
          />
        </Field>
      ) : null}
      {themes.length > 0 ? (
        <>
          <Field label={labels.appearance}>
            <SegmentedControl
              aria-label={labels.appearance}
              options={[
                { value: 'system', label: labels.appearanceSystem },
                { value: 'light', label: labels.appearanceLight },
                { value: 'dark', label: labels.appearanceDark },
              ]}
              value={appearance}
              onValueChange={value => setThemeSettings({ appearance: value as LabAppearance })}
            />
          </Field>
        </>
      ) : null}
      {fields.includes('credentials') ? (
        <Field label={labels.credentials} help={labels.credentialsNote}>
          <Select
            aria-label={labels.credentials}
            value={credentials}
            options={[
              { value: 'same-origin', label: labels.credentialsSameOrigin },
              { value: 'include', label: labels.credentialsInclude },
              { value: 'omit', label: labels.credentialsOmit },
            ]}
            onValueChange={value => save({ credentials: value as RequestSettings['credentials'] })}
          />
        </Field>
      ) : null}
      {fields.includes('timeout') ? (
        <Field label={labels.timeout} help={labels.timeoutNote}>
          <Input
            inputMode="numeric"
            value={timeoutText}
            invalid={wholeSeconds(timeoutText) === undefined}
            onChange={event => {
              const text = event.currentTarget.value;
              setTimeoutText(text);
              const seconds = wholeSeconds(text);
              if (seconds !== undefined) save({ timeoutSeconds: seconds });
            }}
            // Back to the saved value when what was typed isn't one.
            onBlur={() => setTimeoutText(String(timeoutSeconds))}
          />
        </Field>
      ) : null}
      {fields.includes('get') ? (
        <SettingRow
          title={labels.useGet}
          description={labels.useGetNote}
          checked={useGetForQueries}
          onCheckedChange={checked => save({ useGetForQueries: checked })}
        />
      ) : null}
      {fields.includes('documents') ? (
        <SettingRow
          title={labels.openDocuments}
          description={labels.openDocumentsNote}
          options={[
            { value: 'tabs', label: labels.openDocumentsTabs },
            { value: 'list', label: labels.openDocumentsList },
          ]}
          value={openDocuments}
          onValueChange={value => setOpenDocuments(value as OpenDocumentsMode)}
        />
      ) : null}
      {fields.includes('subscriptions') ? (
        <Field label={labels.subscriptions} help={labels.subscriptionsNote}>
          <Select
            aria-label={labels.subscriptions}
            value={subscriptionProtocol}
            options={protocols.map(value => ({ value, label: protocolNames[value] }))}
            onValueChange={value => save({ subscriptionProtocol: value as SubscriptionProtocol })}
          />
        </Field>
      ) : null}
    </Form>
  );
};
