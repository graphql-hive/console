import { useState, type FormEvent } from 'react';
import { Button, Input, Select, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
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
  } = useAppStore.pick(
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
      <div className={styles.settingsHead}>
        <div className={styles.settingsTitle}>{labels.settings}</div>
        <div className={styles.settingsNote}>{labels.settingsNote}</div>
      </div>
      <div className={styles.settingsField}>
        <span className={styles.settingsLabel}>{labels.credentials}</span>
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
        <span className={styles.settingsNote}>{labels.credentialsNote}</span>
      </div>
      <label className={styles.settingsField}>
        <span className={styles.settingsLabel}>{labels.timeout}</span>
        <Input
          inputMode="numeric"
          value={timeoutText}
          invalid={!timeoutValid}
          onChange={event => setTimeoutText(event.currentTarget.value)}
        />
        <span className={styles.settingsNote}>{labels.timeoutNote}</span>
      </label>
      <SettingRow
        title={labels.useGet}
        description={labels.useGetNote}
        checked={draft.useGetForQueries}
        onCheckedChange={checked => setDraft({ ...draft, useGetForQueries: checked })}
      />
      <div className={styles.settingsField}>
        <span className={styles.settingsLabel}>{labels.subscriptions}</span>
        <Select
          aria-label={labels.subscriptions}
          value={draft.subscriptionProtocol}
          options={[
            { value: 'sse', label: labels.protocolSse },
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
        <span className={styles.settingsNote}>{labels.subscriptionsNote}</span>
      </div>
      <div className={styles.settingsActions}>
        <Button variant="secondary" size="sm" type="button" onClick={onClose}>
          {labels.cancel}
        </Button>
        <Button variant="primary" size="sm" type="submit" disabled={!timeoutValid}>
          {labels.save}
        </Button>
      </div>
    </form>
  );
};
