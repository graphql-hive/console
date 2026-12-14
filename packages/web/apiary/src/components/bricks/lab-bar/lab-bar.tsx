import { useEffect, useState, type ReactNode } from 'react';
import { Button, Popover, SegmentedControl, Tooltip } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { LOCAL_ENDPOINT, type LabView } from '../../../store';
import { scope } from '../../../theme/scope';
import { LabSettingsForm } from './lab-settings-form';
import { labBarStyles as styles } from './lab-bar.css';

export type { LabView };

export type LabBarProps = {
  /**
   * Adds the Live and Mock switch. Live sends to the endpoint; Mock answers from the schema with
   * made-up data. Live is off when the host's `data.permissions.liveDisabled` says there is no
   * endpoint to send to.
   */
  mode?: boolean;
  /** The host's own controls at the end of the bar, such as pin and copy link. */
  end?: ReactNode;
};

const VIEWS = [
  { value: 'browse', label: 'Browse' },
  { value: 'compose', label: 'Compose' },
  { value: 'classic', label: 'Classic' },
];

/**
 * The bar over the workspace: which view of the editor is shown, where operations are sent, and
 * the way into Env variables, the preflight script (when the host keeps one) and settings.
 */
export const LabBar = ({ mode, end }: LabBarProps) => {
  const view = useAppStore.use.view();
  const setView = useAppStore.use.setView();
  const { preflight, permissions } = useAppStore.use.data();
  const endpoint = useAppStore.use.endpoint();
  const mock = useAppStore.use.mock();
  const setMock = useAppStore.use.setMock();
  const environmentOpen = useAppStore.use.environmentOpen();
  const setEnvironmentOpen = useAppStore.use.setEnvironmentOpen();
  const preflightOpen = useAppStore.use.preflightOpen();
  const setPreflightOpen = useAppStore.use.setPreflightOpen();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const instanceAttr = useInstanceAttr();
  // With nowhere to send to, every run has to be answered from the schema.
  const liveDisabled = permissions?.liveDisabled === true;
  const mocking = mock || liveDisabled;
  useEffect(() => {
    if (liveDisabled) setMock(true);
  }, [liveDisabled, setMock]);

  return (
    <div {...instanceAttr} className={styles.bar}>
      <SegmentedControl
        size="sm"
        aria-label="View"
        options={VIEWS}
        value={view}
        onValueChange={value => setView(value as LabView)}
      />
      {mode ? (
        <Tooltip
          disabled={!liveDisabled}
          content="There is no endpoint to send to, so Lab answers with made-up data."
        >
          <span className={styles.mode}>
            <SegmentedControl
              size="sm"
              aria-label="Where operations are sent"
              options={[
                { value: 'live', label: 'Live', disabled: liveDisabled },
                { value: 'mock', label: 'Mock' },
              ]}
              value={mocking ? 'mock' : 'live'}
              onValueChange={value => setMock(value === 'mock')}
            />
          </span>
        </Tooltip>
      ) : null}
      <span className={styles.endpoint}>
        {mocking
          ? 'Answers are made up from the schema'
          : endpoint === LOCAL_ENDPOINT
            ? 'Runs in this browser'
            : endpoint}
      </span>
      <div className={styles.end}>
        {preflight ? (
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={preflightOpen}
            onClick={() => setPreflightOpen(!preflightOpen)}
          >
            Preflight
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={environmentOpen}
          onClick={() => setEnvironmentOpen(!environmentOpen)}
        >
          Env variables
        </Button>
        <Popover
          kind="dialog"
          label="Lab settings"
          align="end"
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          trigger={<Button iconOnly variant="ghost" size="sm" icon="gear" label="Lab settings" />}
        >
          <div {...scope}>
            {settingsOpen ? <LabSettingsForm onClose={() => setSettingsOpen(false)} /> : null}
          </div>
        </Popover>
        {end}
      </div>
    </div>
  );
};
