import { useState, type FormEvent } from 'react';
import { Button, Input, Select, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import type { RequestSettings } from '../../../store';
import { labBarStyles as styles } from './lab-bar.css';

const CREDENTIALS = [
  { value: 'same-origin', label: 'Same-origin' },
  { value: 'include', label: 'Include' },
  { value: 'omit', label: 'Omit' },
];

const PROTOCOLS = [
  { value: 'sse', label: 'Server-sent events' },
  { value: 'ws', label: 'WebSocket' },
  { value: 'legacy-ws', label: 'Legacy WebSocket' },
];

/**
 * Lab settings: the request options a person keeps for themselves, in this browser. Nothing
 * changes until Save.
 */
export const LabSettingsForm = ({ onClose }: { onClose: () => void }) => {
  const credentials = useAppStore.use.credentials();
  const timeoutSeconds = useAppStore.use.timeoutSeconds();
  const useGetForQueries = useAppStore.use.useGetForQueries();
  const subscriptionProtocol = useAppStore.use.subscriptionProtocol();
  const save = useAppStore.use.setRequestSettings();

  const [draft, setDraft] = useState<RequestSettings>({
    credentials,
    timeoutSeconds,
    useGetForQueries,
    subscriptionProtocol,
  });
  const [timeout, setTimeoutText] = useState(String(timeoutSeconds));
  const seconds = Number(timeout);
  const timeoutValid = timeout.trim() !== '' && Number.isFinite(seconds) && seconds >= 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!timeoutValid) return;
    save({ ...draft, timeoutSeconds: seconds });
    onClose();
  };

  return (
    <form className={styles.settings} onSubmit={submit}>
      <div className={styles.settingsHead}>
        <div className={styles.settingsTitle}>Lab settings</div>
        <div className={styles.settingsNote}>Kept in this browser.</div>
      </div>
      <div className={styles.settingsField}>
        <span className={styles.settingsLabel}>Credentials</span>
        <Select
          aria-label="Credentials"
          value={draft.credentials}
          options={CREDENTIALS}
          onValueChange={value =>
            setDraft({ ...draft, credentials: value as RequestSettings['credentials'] })
          }
        />
        <span className={styles.settingsNote}>Whether cookies are sent with each request.</span>
      </div>
      <label className={styles.settingsField}>
        <span className={styles.settingsLabel}>Timeout, in seconds</span>
        <Input
          inputMode="numeric"
          value={timeout}
          invalid={!timeoutValid}
          onChange={event => setTimeoutText(event.currentTarget.value)}
        />
        <span className={styles.settingsNote}>
          How long a query or mutation may take. 0 is no limit.
        </span>
      </label>
      <SettingRow
        title="Use GET for queries"
        description="Mutations always use POST."
        checked={draft.useGetForQueries}
        onCheckedChange={checked => setDraft({ ...draft, useGetForQueries: checked })}
      />
      <div className={styles.settingsField}>
        <span className={styles.settingsLabel}>Subscriptions</span>
        <Select
          aria-label="Subscriptions"
          value={draft.subscriptionProtocol}
          options={PROTOCOLS}
          onValueChange={value =>
            setDraft({
              ...draft,
              subscriptionProtocol: value as RequestSettings['subscriptionProtocol'],
            })
          }
        />
        <span className={styles.settingsNote}>
          Server-sent events, WebSocket, or legacy WebSocket.
        </span>
      </div>
      <div className={styles.settingsActions}>
        <Button variant="secondary" size="sm" type="button" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" size="sm" type="submit" disabled={!timeoutValid}>
          Save
        </Button>
      </div>
    </form>
  );
};
