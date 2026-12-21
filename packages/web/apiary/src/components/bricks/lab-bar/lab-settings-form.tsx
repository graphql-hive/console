import { useState } from 'react';
import { themes } from '@graphql-hive/design-tokens';
import {
  Field,
  Form,
  Input,
  SegmentedControl,
  Select,
  SettingRow,
} from '@graphql-hive/honeycomb-primitives';
import { useAppPick } from '../../../state';
import type { LabAppearance, LabTheme, RequestSettings } from '../../../store';
import type { LabBarLabels } from './lab-bar.labels';

const wholeSeconds = (text: string) => {
  const seconds = Number(text);
  return text.trim() !== '' && Number.isInteger(seconds) && seconds >= 0 ? seconds : undefined;
};

/**
 * Lab settings: what a person keeps for themselves, in this browser. Each one applies as it
 * changes. `themes` adds Theme and Appearance at the top.
 */
export const LabSettingsForm = ({
  labels,
  themes: withThemes,
}: {
  labels: LabBarLabels;
  themes?: boolean;
}) => {
  const {
    credentials,
    timeoutSeconds,
    useGetForQueries,
    subscriptionProtocol,
    setRequestSettings: save,
    theme,
    appearance,
    setThemeSettings,
  } = useAppPick(
    'credentials',
    'timeoutSeconds',
    'useGetForQueries',
    'subscriptionProtocol',
    'setRequestSettings',
    'theme',
    'appearance',
    'setThemeSettings',
  );

  // What is typed, which can be on its way to a number. Only a whole number of seconds is saved.
  const [timeoutText, setTimeoutText] = useState(String(timeoutSeconds));

  const themeNames: Record<LabTheme, string> = {
    hive: labels.themeHive,
    blueprint: labels.themeBlueprint,
    synthwave: labels.themeSynthwave,
    computing: labels.themeComputing,
  };

  return (
    <Form size="sm" title={labels.settings} description={labels.settingsNote} onSubmit={() => {}}>
      {withThemes ? (
        <>
          <Field label={labels.theme}>
            <Select
              aria-label={labels.theme}
              value={theme}
              options={themes.map(value => ({ value, label: themeNames[value] }))}
              onValueChange={value => setThemeSettings({ theme: value as LabTheme })}
            />
          </Field>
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
      <SettingRow
        title={labels.useGet}
        description={labels.useGetNote}
        checked={useGetForQueries}
        onCheckedChange={checked => save({ useGetForQueries: checked })}
      />
      <Field label={labels.subscriptions} help={labels.subscriptionsNote}>
        <Select
          aria-label={labels.subscriptions}
          value={subscriptionProtocol}
          options={[
            { value: 'sse', label: labels.protocolSse },
            { value: 'graphql-sse', label: labels.protocolGraphqlSse },
            { value: 'ws', label: labels.protocolWs },
            { value: 'legacy-ws', label: labels.protocolLegacyWs },
          ]}
          onValueChange={value =>
            save({ subscriptionProtocol: value as RequestSettings['subscriptionProtocol'] })
          }
        />
      </Field>
    </Form>
  );
};
