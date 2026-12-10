import { Status } from '@graphql-hive/honeycomb-primitives';
import type { AlertState } from '../../../components/data/alert-state-bar/alert-state-bar';
import type { PageToolbarProps } from '../../../components/navigation/page-toolbar/page-toolbar';
import {
  alertStateNames,
  alertStateTones,
  metricAlertsText,
} from '../../../fixtures/metric-alert-pages';

const text = metricAlertsText;

/** An alert's state as a Status: "Firing for 14 min". */
export const alertStatus = (state: AlertState, since?: string) => (
  <Status tone={alertStateTones[state]}>
    {since ? `${alertStateNames[state]} for ${since}` : alertStateNames[state]}
  </Status>
);

/** New alert in the PageToolbar: off, with the reason, for a viewer or a target at its limit. */
export const newAlertAction = (
  off: 'view only' | 'limit reached' | undefined,
  onNewAlert: (() => void) | undefined,
): NonNullable<PageToolbarProps['action']> => {
  const why = off === 'view only' ? text.noPermission : off ? text.atLimit : undefined;
  return {
    label: text.newAlert,
    onClick: onNewAlert ?? (() => undefined),
    disabled: why !== undefined,
    disabledTitle: why?.title,
    disabledReason: why?.reason,
  };
};
