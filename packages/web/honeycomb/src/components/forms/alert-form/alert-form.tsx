import { useState, type ReactElement, type ReactNode } from 'react';
import {
  CodeBlock,
  Input,
  SegmentedControl,
  type LinkProps,
} from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../blocks/block/block';
import { DataBlock, type DataBlockLabels } from '../../blocks/block/data-block';
import {
  AlertChannelsField,
  type AlertChannelsFieldProps,
} from '../../blocks/metric-alerts/alert-channels-field';
import {
  AlertCondition,
  type AlertConditionProps,
} from '../../blocks/metric-alerts/alert-condition';
import {
  AlertMessage,
  AlertMessageNote,
  type AlertMessageProps,
} from '../../blocks/metric-alerts/alert-message';
import type { AlertChannel } from '../../blocks/metric-alerts/alert-sends-to';
import { TimeSeries, type TimeSeriesProps } from '../../data/time-series/time-series';
import { Grid } from '../../layouts/grid/grid';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { Field } from '../field/field';
import { ReviewRows, type ReviewRowEntry } from '../review-rows/review-rows';
import { Select } from '../select/select';
import { StepForm, type StepFormLabels } from '../step-form/step-form';

type Option = { value: string; label: string };

export type AlertFormValues = {
  metric: string;
  /** All operations, or a saved filter's id. */
  on: string;
  direction: string;
  value: string;
  window: string;
  hold: string;
  /** The ticked channels' ids. */
  channels: string[];
  name: string;
  severity: AlertMessageProps['severity'];
};

export type AlertFormMessage = {
  /** The kinds of channel the alert is sent to, in the order they are offered. */
  kinds: readonly Option[];
  /** What a chat channel gets. */
  chat: Omit<AlertMessageProps, 'kind'>;
  /** What a webhook gets, line by line. */
  payload: readonly string[];
  /** Copy JSON Schema was pressed. */
  onCopySchema: () => void;
};

export type AlertFormLabels = StepFormLabels & {
  /** The three steps' names: "Condition", "Channels", "Name and review". */
  steps: readonly string[];
  watch: { title: string; metric: string; metricHelp: ReactNode; on: string; onHelp: ReactNode };
  fires: AlertConditionProps['labels'] & { title: string };
  chart: DataBlockLabels & { range: string };
  hears: AlertChannelsFieldProps['labels'] & { title: string };
  message: {
    title: string;
    /** Names the switch between kinds of channel. */
    kind: string;
    payload: string;
    copySchema: string;
    /** Under every preview: that its numbers are made up. */
    note: string;
  };
  naming: { title: string; name: string; severity: string };
};

export type AlertFormProps = {
  values: AlertFormValues;
  /** A field changed. `named` is set when the name itself was typed. */
  onValuesChange: (patch: Partial<AlertFormValues>) => void;
  metrics: readonly Option[];
  filters: readonly Option[];
  directions: readonly Option[];
  windows: readonly Option[];
  severities: readonly Option[];
  /** What is wrong with the condition. Next waits on the first step while there is any. */
  errors?: { value?: string; window?: string };
  windowHelp?: string;
  /** The number the alert would watch, with its threshold. */
  chart: {
    title: string;
    series: TimeSeriesProps;
    range: string;
    ranges: readonly Option[];
    onRangeChange: (range: string) => void;
  };
  /** The target's channels. With none, the second step says so. */
  channels: readonly AlertChannel[];
  channelsLink: LinkProps;
  /** Left out while no channel is ticked. */
  message?: AlertFormMessage;
  /** The last step's summary of the first two. */
  review: readonly ReviewRowEntry[];
  /** The alert is being loaded: the first step's blocks wait. */
  loading?: boolean;
  busy?: boolean;
  /** What went wrong when saving. */
  error?: ReactNode;
  labels: AlertFormLabels;
  onCancel: () => void;
  onSubmit: () => void;
};

/**
 * A new alert, or the changes to one, in three steps for a sheet: what to watch and when it
 * fires beside the number it would watch, who hears about it beside the message they would get,
 * and its name and severity over a review.
 */
export function AlertForm({
  values,
  onValuesChange,
  metrics,
  filters,
  directions,
  windows,
  severities,
  errors = {},
  windowHelp,
  chart,
  channels,
  channelsLink,
  message,
  review,
  loading = false,
  busy = false,
  error,
  labels,
  onCancel,
  onSubmit,
}: AlertFormProps): ReactElement {
  const [step, setStep] = useState(0);
  const [pickedKind, setPickedKind] = useState<string>();
  const off = busy || loading;
  const kind = message
    ? (message.kinds.find(option => option.value === pickedKind) ?? message.kinds[0])?.value
    : undefined;

  return (
    <StepForm
      steps={labels.steps}
      current={step}
      error={error}
      busy={busy}
      nextDisabled={
        loading ||
        (step === 0 &&
          (values.value.trim() === '' ||
            errors.value !== undefined ||
            errors.window !== undefined)) ||
        (step === 2 && values.name.trim() === '')
      }
      labels={labels}
      onCancel={onCancel}
      onBack={() => setStep(step - 1)}
      onNext={() => setStep(step + 1)}
      onSubmit={onSubmit}
    >
      {step === 0 ? (
        <Stack gap={4}>
          <Block label={labels.watch.title} loading={loading}>
            <Grid columns={2} gap={4}>
              <Field label={labels.watch.metric} help={labels.watch.metricHelp}>
                <Select
                  aria-label={labels.watch.metric}
                  value={values.metric}
                  onValueChange={metric => onValuesChange({ metric })}
                  options={metrics}
                  disabled={off}
                />
              </Field>
              <Field label={labels.watch.on} help={labels.watch.onHelp}>
                <Select
                  aria-label={labels.watch.on}
                  value={values.on}
                  onValueChange={on => onValuesChange({ on })}
                  options={filters}
                  disabled={off}
                />
              </Field>
            </Grid>
          </Block>
          <Block label={labels.fires.title} loading={loading}>
            <AlertCondition
              direction={values.direction}
              onDirectionChange={direction => onValuesChange({ direction })}
              directions={directions}
              value={values.value}
              onValueChange={value => onValuesChange({ value })}
              valueError={errors.value}
              window={values.window}
              onWindowChange={window => onValuesChange({ window })}
              windows={windows}
              windowHelp={windowHelp}
              windowError={errors.window}
              hold={values.hold}
              onHoldChange={hold => onValuesChange({ hold })}
              disabled={off}
              labels={labels.fires}
            />
          </Block>
          <DataBlock
            variant="tray"
            label={chart.title}
            state={loading ? 'loading' : 'populated'}
            labels={labels.chart}
            skeleton="chart"
            control={
              <SegmentedControl
                size="sm"
                aria-label={labels.chart.range}
                value={chart.range}
                onValueChange={chart.onRangeChange}
                options={chart.ranges}
              />
            }
          >
            <TimeSeries {...chart.series} />
          </DataBlock>
        </Stack>
      ) : step === 1 ? (
        <Stack gap={4}>
          <Block label={labels.hears.title}>
            <AlertChannelsField
              channels={channels}
              value={values.channels}
              onValueChange={ticked => onValuesChange({ channels: ticked })}
              link={channelsLink}
              disabled={off}
              labels={labels.hears}
            />
          </Block>
          {message && kind !== undefined ? (
            <Block
              variant="tray"
              label={labels.message.title}
              control={
                message.kinds.length > 1 ? (
                  <SegmentedControl
                    size="sm"
                    aria-label={labels.message.kind}
                    value={kind}
                    onValueChange={setPickedKind}
                    options={message.kinds}
                  />
                ) : undefined
              }
            >
              <Stack gap={3}>
                {kind === 'slack' || kind === 'teams' || kind === 'discord' ? (
                  <AlertMessage kind={kind} {...message.chat} />
                ) : (
                  <CodeBlock
                    fileName={labels.message.payload}
                    lines={message.payload}
                    copy={{ label: labels.message.copySchema, onClick: message.onCopySchema }}
                  />
                )}
                <AlertMessageNote>{labels.message.note}</AlertMessageNote>
              </Stack>
            </Block>
          ) : null}
        </Stack>
      ) : (
        <Stack gap={4}>
          <Block label={labels.naming.title}>
            <Stack gap={4}>
              <Field label={labels.naming.name}>
                <Input
                  value={values.name}
                  onChange={event => onValuesChange({ name: event.currentTarget.value })}
                  disabled={off}
                />
              </Field>
              <Field label={labels.naming.severity}>
                <Row gap={2}>
                  <SegmentedControl
                    aria-label={labels.naming.severity}
                    value={values.severity}
                    onValueChange={severity =>
                      onValuesChange({ severity: severity as AlertFormValues['severity'] })
                    }
                    options={severities}
                    disabled={off}
                  />
                </Row>
              </Field>
            </Stack>
          </Block>
          <ReviewRows items={review} />
        </Stack>
      )}
    </StepForm>
  );
}
