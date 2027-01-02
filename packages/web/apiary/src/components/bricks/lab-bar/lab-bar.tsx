import { useEffect, useId, useState, type ReactNode } from 'react';
import { Button, Popover, SegmentedControl, Tooltip } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick, useAppValue } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import {
  LOCAL_ENDPOINT,
  type LabTheme,
  type LabView,
  type SubscriptionProtocol,
} from '../../../store';
import { Scoped } from '../../primitives/scoped/scoped';
import type { LabBarLabels } from './lab-bar.labels';
import {
  LabSettingsForm,
  offeredThemes,
  SUBSCRIPTION_PROTOCOLS,
  type LabSetting,
} from './lab-settings-form';
import { useLabTheme } from './use-lab-theme';
import { labBarStyles as styles } from './lab-bar.css';

export type { LabSetting, LabTheme, LabView };

const ALL_SETTINGS: readonly LabSetting[] = [
  'credentials',
  'timeout',
  'get',
  'documents',
  'subscriptions',
];

export type LabBarProps = {
  /** Locks the editor to one view, and the switch goes. */
  view?: LabView;
  /**
   * Adds the Live and Mock switch. Live sends to the endpoint; Mock answers from the schema with
   * made-up data. Live is off when the host's `data.permissions.liveDisabled` says there is no
   * endpoint to send to.
   */
  mode?: boolean;
  /**
   * Adds Theme and Appearance to Lab settings, and sets the page's `data-theme` from them. For a page
   * that is all Lab, such as the one a gateway serves. Leave it out where the host has its own theme.
   * A list offers only those themes: with one there is no Theme to pick, only Appearance, and a
   * saved theme that is not listed moves to the first one given.
   */
  themes?: boolean | readonly LabTheme[];
  /**
   * The settings a person can change, all of them when left out. With none and no `themes`,
   * the gear goes.
   */
  settings?: readonly LabSetting[];
  /**
   * The ways subscriptions can travel, all of them when left out. With one, Lab settings has no
   * choice to offer, and a saved choice the endpoint does not take moves to the first one given.
   */
  subscriptionProtocols?: readonly SubscriptionProtocol[];
  /**
   * The host's own controls at the end of the bar, such as CopyLinkButton. They share a tray with
   * the gear, for a page where Lab is the whole UI.
   */
  end?: ReactNode;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<LabBarLabels>;
};

/**
 * The bar over the workspace: which view of the editor is shown, where operations are sent, and
 * the way into Env variables, the preflight script (when the host keeps one) and settings.
 */
export const LabBar = ({
  view: lockedView,
  mode,
  themes,
  settings = ALL_SETTINGS,
  subscriptionProtocols,
  end,
  labels: own,
}: LabBarProps) => {
  const labels = useLabels('labBar', own);
  const offered = offeredThemes(themes);
  useLabTheme(offered);
  const {
    view,
    setView,
    endpoint,
    mock,
    setMock,
    environmentOpen,
    setEnvironmentOpen,
    preflightOpen,
    preflightDraft,
    setPreflightOpen,
    subscriptionProtocol,
    setRequestSettings,
  } = useAppPick(
    'view',
    'setView',
    'endpoint',
    'mock',
    'setMock',
    'environmentOpen',
    'setEnvironmentOpen',
    'preflightOpen',
    'preflightDraft',
    'setPreflightOpen',
    'subscriptionProtocol',
    'setRequestSettings',
  );
  const { preflight, permissions } = useAppValue('data');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const instanceAttr = useInstanceAttr();
  // With nowhere to send to, every run has to be answered from the schema.
  const liveDisabled = permissions?.liveDisabled === true;
  const reasonId = useId();
  const mocking = mock || liveDisabled;
  const protocols = SUBSCRIPTION_PROTOCOLS.filter(
    protocol => !subscriptionProtocols?.length || subscriptionProtocols.includes(protocol),
  );
  const [firstProtocol] = protocols;
  const protocolAllowed = protocols.includes(subscriptionProtocol);
  useEffect(() => {
    if (!protocolAllowed && firstProtocol) {
      setRequestSettings({ subscriptionProtocol: firstProtocol });
    }
  }, [protocolAllowed, firstProtocol, setRequestSettings]);
  const fields = settings.filter(field => field !== 'subscriptions' || protocols.length > 1);

  const gear =
    offered.length > 0 || fields.length > 0 ? (
      <Popover
        kind="dialog"
        label={labels.settings}
        align="end"
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        trigger={<Button iconOnly variant="ghost" size="sm" icon="gear" label={labels.settings} />}
      >
        <Scoped>
          {settingsOpen ? (
            <LabSettingsForm
              labels={labels}
              themes={offered}
              fields={fields}
              protocols={protocols}
            />
          ) : null}
        </Scoped>
      </Popover>
    ) : null;

  return (
    <div {...instanceAttr} className={styles.bar}>
      {lockedView ? null : (
        <SegmentedControl
          size="sm"
          aria-label={labels.view}
          options={[
            {
              value: 'panel',
              label: labels.sidePanel,
              description: labels.sidePanelNote,
              icon: 'panes-three',
              iconOnly: true,
            },
            {
              value: 'inline',
              label: labels.inlineFields,
              description: labels.inlineFieldsNote,
              icon: 'panes-two',
              iconOnly: true,
            },
          ]}
          value={view}
          onValueChange={value => setView(value as LabView)}
        />
      )}
      {mode ? (
        <Tooltip disabled={!liveDisabled} content={labels.liveDisabled}>
          <span className={styles.mode}>
            <SegmentedControl
              size="sm"
              aria-label={labels.mode}
              aria-describedby={liveDisabled ? reasonId : undefined}
              options={[
                { value: 'live', label: labels.live, disabled: liveDisabled },
                { value: 'mock', label: labels.mock },
              ]}
              value={mocking ? 'mock' : 'live'}
              onValueChange={value => setMock(value === 'mock')}
            />
            {/* The tip only shows on hover, so the reason is also the switch's description. */}
            {liveDisabled ? (
              <span id={reasonId} hidden>
                {labels.liveDisabled}
              </span>
            ) : null}
          </span>
        </Tooltip>
      ) : null}
      <span className={styles.endpoint}>
        {mocking ? labels.mocking : endpoint === LOCAL_ENDPOINT ? labels.local : endpoint}
      </span>
      <div className={styles.end}>
        {preflight ? (
          <Button
            variant="ghost"
            size="sm"
            aria-haspopup="dialog"
            aria-expanded={preflightOpen}
            onClick={() => setPreflightOpen(true)}
          >
            {labels.preflight}
            {preflightDraft === undefined ? null : (
              <span className={styles.unsaved} role="img" aria-label={labels.preflightUnsaved} />
            )}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          aria-haspopup="dialog"
          aria-expanded={environmentOpen}
          onClick={() => setEnvironmentOpen(true)}
        >
          {labels.envVariables}
        </Button>
        {end ? (
          <div className={styles.tray}>
            {gear}
            {end}
          </div>
        ) : (
          gear
        )}
      </div>
    </div>
  );
};
