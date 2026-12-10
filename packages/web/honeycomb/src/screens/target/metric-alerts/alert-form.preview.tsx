import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Banner,
  Button,
  CodeBlock,
  Input,
  SegmentedControl,
} from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../components/blocks/block/block';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { AlertChannelsField } from '../../../components/blocks/metric-alerts/alert-channels-field';
import { AlertCondition } from '../../../components/blocks/metric-alerts/alert-condition';
import {
  AlertMessage,
  AlertMessageNote,
} from '../../../components/blocks/metric-alerts/alert-message';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { TimeSeries } from '../../../components/data/time-series/time-series';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { Field } from '../../../components/forms/field/field';
import { Select } from '../../../components/forms/select/select';
import { Grid } from '../../../components/layouts/grid/grid';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { Row } from '../../../components/layouts/row/row';
import { Stack } from '../../../components/layouts/stack/stack';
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
  alertFormSeverities,
  alertFormStart,
  alertFormText,
  alertFormValid,
  alertFormWindowHelp,
  alertFormWindows,
  alertWebhookSchema,
  type AlertFormChannelKind,
  type AlertFormValues,
} from '../../../fixtures/alert-form';
import { dataBlockLabels, toastLabels } from '../../../fixtures/labels';
import {
  alertPages,
  alertRulesAtLimit,
  metricAlertsText,
} from '../../../fixtures/metric-alert-pages';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/MetricAlerts/AlertForm';

const modes = ['new', 'edit'] as const;
const states = [
  'default',
  'percent change',
  'value error',
  'no channels',
  'limit reached',
  'save fails',
  'loading',
  'couldn’t load',
  'no access',
] as const;

type Props = {
  /** A new alert, or the changes to one. */
  mode: (typeof modes)[number];
  state: (typeof states)[number];
  /** The alert to edit, by its id. */
  alert?: string;
  /** A new alert opens with this saved filter picked, by its id. */
  filter?: string;
  backLink?: FixtureLink;
  channelsLink?: FixtureLink;
  onCancel?: () => void;
  /** The alert was created or saved, under this name. */
  onSaved?: (name: string) => void;
};

const text = alertFormText;
const shell = { scope: 'target', startOn: { section: 'Metric Alerts', page: 'Rules' } } as const;
// Stands in for the request.
const wait = 700;

const start = ({ mode, state, alert, filter }: Props): AlertFormValues => {
  const channels = state === 'no channels' ? { channels: [] } : {};
  if (mode === 'edit') {
    const name = alertRulesAtLimit.find(row => row.id === alert)?.name;
    const values =
      alertFormStart[
        alert && alert in alertPages
          ? (alert as keyof typeof alertPages)
          : state === 'percent change' || state === 'value error'
            ? 'traffic-halved'
            : 'checkout-p95'
      ];
    return { ...values, ...channels, ...(name ? { name } : {}) };
  }
  const values =
    alertFormStart[
      state === 'percent change' || state === 'value error' ? 'percent change' : 'latency'
    ];
  const picked =
    filter && alertFormFilters.some(option => option.value === filter)
      ? { ...values, on: filter }
      : values;
  return {
    ...picked,
    ...channels,
    ...(state === 'value error' ? { value: '120' } : {}),
    ...(picked === values ? {} : { name: alertFormName(picked) }),
  };
};

export function AlertForm(props: Props): ReactElement {
  const { mode, state, backLink, channelsLink, onCancel, onSaved } = props;
  const toasts = useToast();
  const words = text[mode];

  const [values, setValues] = useState(() => start(props));
  // What the chart and the message show: the form as it last made sense.
  const [shown, setShown] = useState(values);
  // The name follows the form until it is typed over. An alert being edited keeps its own.
  const [named, setNamed] = useState(mode === 'edit');
  const [range, setRange] = useState('7d');
  const [pickedKind, setPickedKind] = useState('slack');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [retried, setRetried] = useState(false);

  const back = { children: text.back, href: '#', ...backLink };

  if (state === 'no access' || (state === 'limit reached' && mode === 'new')) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              state === 'no access' ? (
                <PageHead titleKind="name" back={back} title={metricAlertsText.name} />
              ) : (
                <PageHead
                  back={back}
                  overline={text.overline}
                  title={text.limit.title}
                  lede={text.limit.lede}
                />
              )
            }
          >
            {state === 'no access' ? (
              <NoAccessBlock
                labels={{ title: metricAlertsText.name, message: metricAlertsText.noAccess }}
              />
            ) : null}
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const noChannels = state === 'no channels';
  const off = busy || loading;

  const change = (patch: Partial<AlertFormValues>) => {
    const merged = { ...values, ...patch };
    const next =
      named || 'name' in patch || 'severity' in patch || 'channels' in patch
        ? merged
        : { ...merged, name: alertFormName(merged) };
    setValues(next);
    if (alertFormValid(next)) {
      setShown(next);
    }
  };

  const errors = alertFormErrors(values);
  const { title: chartTitle, chart } = alertFormChart(shown);
  const message = alertFormMessage(shown);
  // Only the kinds of channel the alert is sent to, in one order.
  const kinds = text.message.kinds.filter(kind =>
    values.channels.some(id => alertFormChannelKinds[id] === kind.value),
  );
  const channelKind = (kinds.find(kind => kind.value === pickedKind) ?? kinds[0])?.value as
    | AlertFormChannelKind
    | undefined;

  const submit = () => {
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (state === 'save fails') {
        toasts.add({ tone: 'danger', title: words.failed(values.name) });
        return;
      }
      toasts.add({ tone: 'success', title: words.done(values.name) });
      onSaved?.(values.name);
    }, wait);
  };

  const head = (
    <PageHead
      back={back}
      overline={text.overline}
      title={mode === 'edit' ? text.edit.title(start(props).name) : text.new.title}
      lede={words.lede}
      loading={loading}
    />
  );

  if (failed) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide toolbar={toolbar} head={head}>
            <Banner tone="danger" action={{ label: text.retry, onClick: () => setRetried(true) }}>
              {text.couldntLoad}
            </Banner>
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  return (
    <FixtureShell {...shell}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={head}
          asideWidth="half"
          aside={
            <>
              <DataBlock
                variant="panel"
                label={chartTitle}
                state={loading ? 'loading' : 'populated'}
                labels={dataBlockLabels(chartTitle)}
                skeleton="chart"
                control={
                  <SegmentedControl
                    size="sm"
                    aria-label={text.range}
                    value={range}
                    onValueChange={setRange}
                    options={alertFormRanges}
                  />
                }
              >
                <TimeSeries {...chart} />
              </DataBlock>
              {channelKind === undefined || loading ? null : (
                <Block
                  variant="tray"
                  label={text.message.title}
                  control={
                    kinds.length > 1 ? (
                      <SegmentedControl
                        size="sm"
                        aria-label={text.message.kind}
                        value={channelKind}
                        onValueChange={setPickedKind}
                        options={kinds}
                      />
                    ) : undefined
                  }
                >
                  <Stack gap={3}>
                    {channelKind === 'webhook' ? (
                      <CodeBlock
                        fileName={text.message.payload}
                        lines={alertFormPayload(shown)}
                        copy={{
                          label: copied ? text.message.copied : text.message.copySchema,
                          onClick: () => {
                            void navigator.clipboard?.writeText(
                              JSON.stringify(alertWebhookSchema, null, 2),
                            );
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1500);
                          },
                        }}
                      />
                    ) : (
                      <AlertMessage
                        kind={channelKind}
                        {...message}
                        link={{ href: '#', children: text.message.link }}
                      />
                    )}
                    <AlertMessageNote>{text.message.illustrative}</AlertMessageNote>
                  </Stack>
                </Block>
              )}
            </>
          }
        >
          {/* Figma sets the blocks 16px apart and the buttons 40px under them. */}
          <Stack gap={10}>
            <Stack gap={4}>
              <Block label={text.watch.title} loading={loading}>
                <Grid columns={2} gap={4}>
                  <Field label={text.watch.metric} help={text.watch.metricHelp}>
                    <Select
                      aria-label={text.watch.metric}
                      value={values.metric}
                      onValueChange={metric => change({ metric })}
                      options={alertFormMetrics}
                      disabled={off}
                    />
                  </Field>
                  <Field label={text.watch.on} help={text.watch.onHelp}>
                    <Select
                      aria-label={text.watch.on}
                      value={values.on}
                      onValueChange={on => change({ on })}
                      options={alertFormFilters}
                      disabled={off}
                    />
                  </Field>
                </Grid>
              </Block>
              <Block label={text.fires.title} loading={loading}>
                <AlertCondition
                  direction={values.direction}
                  onDirectionChange={direction => change({ direction })}
                  directions={alertFormDirections}
                  value={values.value}
                  onValueChange={value => change({ value })}
                  valueError={errors.value}
                  window={values.window}
                  onWindowChange={next => change({ window: next })}
                  windows={alertFormWindows}
                  windowHelp={alertFormWindowHelp(values)}
                  windowError={errors.window}
                  hold={values.hold}
                  onHoldChange={hold => change({ hold })}
                  disabled={off}
                  labels={{ ...text.fires, value: text.fires.values[alertFormKind(values)] }}
                />
              </Block>
              <Block label={text.hears.title} loading={loading}>
                <AlertChannelsField
                  channels={noChannels ? [] : alertFormChannels}
                  value={values.channels}
                  onValueChange={channels => change({ channels })}
                  link={{ href: '#', children: text.hears.link, ...channelsLink }}
                  disabled={off}
                  labels={text.hears}
                />
              </Block>
              <Block label={text.naming.title} loading={loading}>
                <Stack gap={4}>
                  <Field label={text.naming.name}>
                    <Input
                      value={values.name}
                      onChange={event => {
                        setNamed(true);
                        change({ name: event.currentTarget.value });
                      }}
                      disabled={off}
                    />
                  </Field>
                  <Field label={text.naming.severity}>
                    <Row gap={2}>
                      <SegmentedControl
                        aria-label={text.naming.severity}
                        value={values.severity}
                        onValueChange={severity =>
                          change({ severity: severity as AlertFormValues['severity'] })
                        }
                        options={alertFormSeverities}
                        disabled={off}
                      />
                    </Row>
                  </Field>
                </Stack>
              </Block>
            </Stack>
            <Row gap={2}>
              <Button variant="primary" disabled={off || !alertFormValid(values)} onClick={submit}>
                {words.submit}
              </Button>
              <Button variant="secondary" disabled={busy} onClick={onCancel ?? (() => undefined)}>
                {text.cancel}
              </Button>
            </Row>
          </Stack>
        </PageWide>
      )}
    </FixtureShell>
  );
}

type Values = Pick<Props, 'mode' | 'state'>;

export function TargetAlertForm(values: Values): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <AlertForm {...values} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / New alert and its Edit state, on Page / Wide with a half-width aside: what to
 * watch, when it fires, who hears about it and what it is called, beside the number it would watch
 * and the message a channel would get.
 */
export const AlertFormScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    mode: { type: 'radio', options: modes, default: 'new' },
    state: { type: 'select', options: states, default: 'default' },
  }),
  render: values => <TargetAlertForm key={Object.values(values).join('-')} {...values} />,
});
