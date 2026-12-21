import { useState, type FormEvent } from 'react';
import {
  Field,
  FormActions,
  Input,
  Select,
  SettingRow,
  Stack,
} from '@graphql-hive/honeycomb-primitives';
import { useAppPick } from '../../../state';
import type { RequestSettings } from '../../../store';
import type { LabBarLabels } from './lab-bar.labels';
import { labBarStyles as styles } from './lab-bar.css';

/**
 * Lab settings: the request options a person keeps for themselves, in this browser. Nothing
 * changes until Save.
 */
export const LabSettingsForm = ({
  onClose,
  labels,
}: {
  onClose: () => void;
  labels: LabBarLabels;
}) => {
  const {
    credentials,
    timeoutSeconds,
    useGetForQueries,
    subscriptionProtocol,
    setRequestSettings: save,
  } = useAppPick(
    'credentials',
    'timeoutSeconds',
    'useGetForQueries',
    'subscriptionProtocol',
    'setRequestSettings',
  );

  const [draft, setDraft] = useState<RequestSettings>({
    credentials,
    timeoutSeconds,
    useGetForQueries,
    subscriptionProtocol,
  });
  const [timeoutText, setTimeoutText] = useState(String(timeoutSeconds));
  const seconds = Number(timeoutText);
  const timeoutValid = timeoutText.trim() !== '' && Number.isFinite(seconds) && seconds >= 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!timeoutValid) return;
    save({ ...draft, timeoutSeconds: seconds });
    onClose();
  };

  return (
    <form className={styles.settings} onSubmit={submit}>
      <Stack gap={1}>
        <div className={styles.settingsTitle}>{labels.settings}</div>
        <div className={styles.settingsNote}>{labels.settingsNote}</div>
      </Stack>
      <Field label={labels.credentials} help={labels.credentialsNote}>
        <Select
          aria-label={labels.credentials}
          value={draft.credentials}
          options={[
            { value: 'same-origin', label: labels.credentialsSameOrigin },
            { value: 'include', label: labels.credentialsInclude },
            { value: 'omit', label: labels.credentialsOmit },
          ]}
          onValueChange={value =>
            setDraft({ ...draft, credentials: value as RequestSettings['credentials'] })
          }
        />
      </Field>
      <Field label={labels.timeout} help={labels.timeoutNote}>
        <Input
          inputMode="numeric"
          value={timeoutText}
          invalid={!timeoutValid}
          onChange={event => setTimeoutText(event.currentTarget.value)}
        />
      </Field>
      <SettingRow
        title={labels.useGet}
        description={labels.useGetNote}
        checked={draft.useGetForQueries}
        onCheckedChange={checked => setDraft({ ...draft, useGetForQueries: checked })}
      />
      <Field label={labels.subscriptions} help={labels.subscriptionsNote}>
        <Select
          aria-label={labels.subscriptions}
          value={draft.subscriptionProtocol}
          options={[
            { value: 'sse', label: labels.protocolSse },
            { value: 'graphql-sse', label: labels.protocolGraphqlSse },
            { value: 'ws', label: labels.protocolWs },
            { value: 'legacy-ws', label: labels.protocolLegacyWs },
          ]}
          onValueChange={value =>
            setDraft({
              ...draft,
              subscriptionProtocol: value as RequestSettings['subscriptionProtocol'],
            })
          }
        />
      </Field>
      <FormActions
        size="sm"
        actions={[
          { label: labels.cancel, variant: 'secondary', onClick: onClose },
          { label: labels.save, submit: true, disabled: !timeoutValid },
        ]}
      />
    </form>
  );
};
