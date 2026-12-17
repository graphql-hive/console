import { useState, type ReactElement } from 'react';
import { useToast } from '@graphql-hive/honeycomb-primitives';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { AlertForm, type AlertFormValues } from '../../../components/forms/alert-form/alert-form';
import {
  alertFormChannelKinds,
  alertFormChannels,
  alertFormChart,
  alertFormDirections,
  alertFormErrors,
  alertFormFilters,
  alertFormKind,
  alertFormMessage,
  alertFormMetrics,
  alertFormName,
  alertFormPayload,
  alertFormRanges,
  alertFormReview,
  alertFormSeverities,
  alertFormStart,
  alertFormText,
  alertFormValid,
  alertFormWindowHelp,
  alertFormWindowsFor,
  alertWebhookSchema,
} from '../../../fixtures/alert-form';
import { dataBlockLabels, sheetLabels } from '../../../fixtures/labels';
import { alertPages, alertRulesAtLimit } from '../../../fixtures/metric-alert-pages';
import type { AlertFormOptions } from '../../../fixtures/queries/metric-alerts';
import type { FixtureLink } from '../../fixture-shell';

export const alertSheetStates = ['default', 'no channels', 'save fails', 'loading'] as const;

export type AlertSheetProps = {
  /** A new alert, or the changes to one. */
  mode: 'new' | 'edit';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state?: (typeof alertSheetStates)[number];
  /** The alert to edit, by its id. */
  alert?: string;
  /** A new alert opens with this saved filter picked, by its id. */
  filter?: string;
  channelsLink?: FixtureLink;
  /** The channels and saved filters to pick from, in place of Figma's. */
  options?: AlertFormOptions;
  /** What the form opens on, in place of Figma's alert. */
  values?: AlertFormValues;
  /** Sends the filled form, and gives back why it was refused if it was. */
  onSend?: (values: AlertFormValues) => string | undefined;
  /** The alert was created or saved, under this name. */
  onSaved?: (name: string) => void;
};

const text = alertFormText;
// Stands in for the request.
const wait = 700;

const start = (props: AlertSheetProps): AlertFormValues => {
  const { mode, state, alert, filter, options } = props;
  const channels = state === 'no channels' ? { channels: [] } : {};
  if (props.values) {
    return { ...props.values, ...channels };
  }
  if (options) {
    // Figma's new alert, on what this target has: no channel is ticked until one is picked.
    const on = options.filters.some(option => option.value === filter) ? filter! : 'all';
    const picked = { ...alertFormStart.latency, on, channels: [] };
    return { ...picked, name: alertFormName(picked, options.filters) };
  }
  if (mode === 'edit') {
    const name = alertRulesAtLimit.find(row => row.id === alert)?.name;
    const values =
      alertFormStart[
        alert && alert in alertPages ? (alert as keyof typeof alertPages) : 'checkout-p95'
      ];
    return { ...values, ...channels, ...(name ? { name } : {}) };
  }
  const values = alertFormStart.latency;
  const picked =
    filter && alertFormFilters.some(option => option.value === filter)
      ? { ...values, on: filter }
      : values;
  return {
    ...picked,
    ...channels,
    ...(picked === values ? {} : { name: alertFormName(picked) }),
  };
};

function AlertSheetForm(props: AlertSheetProps): ReactElement {
  const { mode, state = 'default', channelsLink, options, onOpenChange, onSend, onSaved } = props;
  const filters = options?.filters ?? alertFormFilters;
  const channels = options?.channels ?? alertFormChannels;
  const channelKinds = options?.channelKinds ?? alertFormChannelKinds;
  const toasts = useToast();
  const words = text[mode];
  const [values, setValues] = useState(() => start(props));
  // What the chart and the message show: the form as it last made sense.
  const [shown, setShown] = useState(values);
  // The name follows the form until it is typed over. An alert being edited keeps its own.
  const [named, setNamed] = useState(mode === 'edit');
  const [range, setRange] = useState('7d');
  const [busy, setBusy] = useState(false);

  const change = (patch: Partial<AlertFormValues>) => {
    const merged = { ...values, ...patch };
    if ('name' in patch) {
      setNamed(true);
    }
    const next =
      named || 'name' in patch || 'severity' in patch || 'channels' in patch
        ? merged
        : { ...merged, name: alertFormName(merged, filters) };
    setValues(next);
    if (alertFormValid(next)) {
      setShown(next);
    }
  };

  const { title: chartTitle, chart } = alertFormChart(shown, filters);
  // Only the kinds of channel the alert is sent to, in one order.
  const kinds = text.message.kinds.filter(kind =>
    values.channels.some(id => channelKinds[id] === kind.value),
  );

  const submit = () => {
    if (onSend && state !== 'save fails') {
      const refused = onSend(values);
      if (refused) {
        toasts.add({ tone: 'danger', title: refused });
        return;
      }
      toasts.add({ tone: 'success', title: words.done(values.name) });
      onOpenChange(false);
      onSaved?.(values.name);
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (state === 'save fails') {
        toasts.add({ tone: 'danger', title: words.failed(values.name) });
        return;
      }
      toasts.add({ tone: 'success', title: words.done(values.name) });
      onOpenChange(false);
      onSaved?.(values.name);
    }, wait);
  };

  return (
    <AlertForm
      values={values}
      onValuesChange={change}
      metrics={alertFormMetrics}
      filters={filters}
      directions={alertFormDirections}
      windows={alertFormWindowsFor(values)}
      severities={alertFormSeverities}
      errors={alertFormErrors(values)}
      windowHelp={alertFormWindowHelp(values)}
      chart={{
        title: chartTitle,
        series: chart,
        range,
        ranges: alertFormRanges,
        onRangeChange: setRange,
      }}
      channels={state === 'no channels' ? [] : channels}
      channelsLink={{ href: '#', children: text.hears.link, ...channelsLink }}
      message={
        kinds.length > 0
          ? {
              kinds,
              chat: {
                ...alertFormMessage(shown),
                link: { href: '#', children: text.message.link },
              },
              payload: alertFormPayload(shown),
              onCopySchema: () => {
                void navigator.clipboard?.writeText(JSON.stringify(alertWebhookSchema, null, 2));
                toasts.add({ tone: 'success', title: text.message.copied });
              },
            }
          : undefined
      }
      review={alertFormReview(values, filters, channels)}
      loading={state === 'loading'}
      busy={busy}
      labels={{
        steps: text.steps,
        progress: text.progress,
        cancel: text.cancel,
        back: text.backStep,
        next: text.next,
        submit: words.submit,
        watch: text.watch,
        fires: { ...text.fires, value: text.fires.values[alertFormKind(values)] },
        chart: { ...dataBlockLabels(chartTitle), range: text.range },
        hears: text.hears,
        message: {
          title: text.message.title,
          kind: text.message.kind,
          payload: text.message.payload,
          copySchema: text.message.copySchema,
          note: text.message.illustrative,
        },
        naming: text.naming,
      }}
      onCancel={() => onOpenChange(false)}
      onSubmit={submit}
    />
  );
}

/**
 * Figma's New alert and Edit alert: the three-step form in a 540 Sheet, over Alert rules or an
 * alert's page. It needs a ToastProvider above it.
 */
export function AlertSheet(props: AlertSheetProps): ReactElement {
  const { mode, open, onOpenChange } = props;
  return (
    <Sheet
      fill
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'edit' ? text.edit.title(start(props).name) : text.new.title}
      description={text[mode].lede}
      labels={sheetLabels}
    >
      {open ? <AlertSheetForm {...props} /> : null}
    </Sheet>
  );
}
