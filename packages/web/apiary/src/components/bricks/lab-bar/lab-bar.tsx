import { useEffect, type ReactNode } from 'react';
import { Button, Popover, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { LOCAL_ENDPOINT } from '../../../store';
import { scope } from '../../../theme/scope';
import { labBarStyles as styles } from './lab-bar.css';

export type LabView = 'browse' | 'compose' | 'classic';

export type LabBarProps = {
  view: LabView;
  onViewChange: (view: LabView) => void;
  /**
   * Adds the Live and Mock switch. Live sends to the endpoint; Mock answers from the schema with
   * made-up data. `liveDisabled` is for a host with no endpoint to send to.
   */
  mode?: { liveDisabled?: boolean };
  /** What the gear opens: the request options a person keeps for themselves. */
  settings?: ReactNode;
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
 * the way into Env variables and settings.
 */
export const LabBar = ({ view, onViewChange, mode, settings, end }: LabBarProps) => {
  const endpoint = useAppStore.use.endpoint();
  const mock = useAppStore.use.mock();
  const setMock = useAppStore.use.setMock();
  const environmentOpen = useAppStore.use.environmentOpen();
  const setEnvironmentOpen = useAppStore.use.setEnvironmentOpen();
  const instanceAttr = useInstanceAttr();
  const mocking = mock || mode?.liveDisabled === true;
  // With nowhere to send to, every run has to be answered from the schema.
  const liveDisabled = mode?.liveDisabled === true;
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
        onValueChange={value => onViewChange(value as LabView)}
      />
      {mode ? (
        <SegmentedControl
          size="sm"
          aria-label="Where operations are sent"
          options={[
            { value: 'live', label: 'Live', disabled: mode.liveDisabled },
            { value: 'mock', label: 'Mock' },
          ]}
          value={mocking ? 'mock' : 'live'}
          onValueChange={value => setMock(value === 'mock')}
        />
      ) : null}
      <span className={styles.endpoint}>
        {mocking
          ? 'Answers are made up from the schema'
          : endpoint === LOCAL_ENDPOINT
            ? 'Runs in this browser'
            : endpoint}
      </span>
      <div className={styles.end}>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={environmentOpen}
          onClick={() => setEnvironmentOpen(!environmentOpen)}
        >
          Env variables
        </Button>
        {settings ? (
          <Popover
            label="Lab settings"
            align="end"
            trigger={<Button iconOnly variant="ghost" size="sm" icon="gear" label="Lab settings" />}
          >
            <div {...scope}>{settings}</div>
          </Popover>
        ) : null}
        {end}
      </div>
    </div>
  );
};
