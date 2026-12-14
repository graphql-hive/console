import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  alertFormChannels,
  alertFormDirections,
  alertFormErrors,
  alertFormKind,
  alertFormMessage,
  alertFormStart,
  alertFormText,
  alertFormWindowHelp,
  alertFormWindows,
  type AlertFormValues,
} from '../../../fixtures/alert-form';
import { dataBlockLabels } from '../../../fixtures/labels';
import { alertPages, alertPageText, alertStateNames } from '../../../fixtures/metric-alert-pages';
import { ManageBlock } from '../manage-block/manage-block';
import { AlertChannelsField } from './alert-channels-field';
import { AlertCondition } from './alert-condition';
import { AlertMessage } from './alert-message';
import { AlertLinks, AlertSendsTo } from './alert-sends-to';
import { AlertStateBlock } from './alert-state-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/MetricAlerts';

const text = alertPageText;
const page = alertPages['checkout-p95'];

/** Figma's Block / State: an alert's states over the range, with a legend. */
export const State = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['populated', 'loading', 'error'], default: 'populated' },
    paused: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <AlertStateBlock
        state={values.state}
        segments={values.paused ? [...page.weekNormal, { state: 'paused', share: 40 }] : page.week}
        legend={values.paused ? ['normal', 'pending', 'firing', 'recovering', 'paused'] : undefined}
        labels={{ ...dataBlockLabels(text.state.title), ...text.state, states: alertStateNames }}
        onRetry={() => {}}
      />
    </div>
  ),
});

function Manage(): ReactElement {
  const [checking, setChecking] = useState(true);
  return (
    <ManageBlock
      label={text.manage.title}
      toggle={{
        label: text.manage.checking,
        description: checking ? text.manage.on : text.manage.off,
        checked: checking,
        onCheckedChange: setChecking,
      }}
    />
  );
}

/** The trays beside an alert: where it sends, where to read more, and Manage. */
export const Aside = createPreview({
  controls: defineControls({
    channels: { type: 'radio', options: ['two', 'none'], default: 'two' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.s}>
        <div className={blockPreviewStyles.stack}>
          <AlertSendsTo
            channels={values.channels === 'none' ? [] : page.channels}
            link={{ href: '#', children: text.channels }}
            labels={text.sendsTo}
          />
          <AlertLinks
            links={[
              { id: 'insights', href: '#', children: page.links.insights },
              { id: 'traces', href: '#', children: page.links.traces },
            ]}
            labels={{ title: page.more }}
          />
          <Manage />
        </div>
      </div>
    </div>
  ),
});

const conditions: Record<string, Partial<AlertFormValues>> = {
  latency: {},
  'error-rate': { metric: 'error-rate', on: 'all', value: '2', window: '5' },
  requests: { metric: 'requests', on: 'all', value: '1000', window: '60' },
  change: alertFormStart['percent change'],
};

function Condition({ kind, state }: { kind: string; state: string }): ReactElement {
  const [values, setValues] = useState<AlertFormValues>({
    ...alertFormStart.latency,
    ...conditions[kind],
    ...(state === 'value-error' ? { value: '120' } : {}),
    ...(state === 'window-error' ? { window: '10080' } : {}),
  });
  const change = (patch: Partial<AlertFormValues>) => setValues({ ...values, ...patch });
  const errors = alertFormErrors(values);
  return (
    <AlertCondition
      direction={values.direction}
      onDirectionChange={direction => change({ direction })}
      directions={alertFormDirections}
      value={values.value}
      onValueChange={value => change({ value })}
      valueError={errors.value}
      window={values.window}
      onWindowChange={window => change({ window })}
      windows={alertFormWindows}
      windowHelp={alertFormWindowHelp(values)}
      windowError={errors.window}
      hold={values.hold}
      onHoldChange={hold => change({ hold })}
      labels={{ ...alertFormText.fires, value: alertFormText.fires.values[alertFormKind(values)] }}
    />
  );
}

/**
 * Figma's AlertCondition. The value error shows on a percentage, and the window error on a change
 * whose window is longer than half the target's history.
 */
export const ConditionFields = createPreview({
  controls: defineControls({
    kind: {
      type: 'radio',
      options: ['latency', 'error-rate', 'requests', 'change'],
      default: 'latency',
    },
    state: {
      type: 'radio',
      options: ['default', 'value-error', 'window-error'],
      default: 'default',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Condition key={`${values.kind}-${values.state}`} {...values} />
    </div>
  ),
});

function Channels({ none }: { none: boolean }): ReactElement {
  const [value, setValue] = useState(alertFormStart.latency.channels);
  return (
    <AlertChannelsField
      channels={none ? [] : alertFormChannels}
      value={value}
      onValueChange={setValue}
      link={{ href: '#', children: alertFormText.hears.link }}
      labels={alertFormText.hears}
    />
  );
}

/** The alert form's channels, and the message a chat channel gets when the alert fires. */
export const FormParts = createPreview({
  controls: defineControls({
    channels: { type: 'radio', options: ['four', 'none'], default: 'four' },
    alert: { type: 'radio', options: ['latency', 'percent change'], default: 'latency' },
    message: { type: 'radio', options: ['slack', 'teams', 'discord'], default: 'slack' },
    severity: { type: 'radio', options: ['info', 'warning', 'critical'], default: 'warning' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.stack}>
        <Channels none={values.channels === 'none'} />
        <AlertMessage
          kind={values.message}
          {...alertFormMessage({ ...alertFormStart[values.alert], severity: values.severity })}
          link={{ href: '#', children: alertFormText.message.link }}
        />
      </div>
    </div>
  ),
});
