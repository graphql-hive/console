import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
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
  alertFormPayload,
  alertFormRanges,
  alertFormReview,
  alertFormSeverities,
  alertFormStart,
  alertFormText,
  alertFormWindowHelp,
  alertFormWindowsFor,
} from '../../../fixtures/alert-form';
import { dataBlockLabels, sheetLabels } from '../../../fixtures/labels';
import { Sheet } from '../../floating/sheet/sheet';
import { AlertForm } from './alert-form';

export const nav: NavPath = 'Forms/AlertForm';

const text = alertFormText;
const alerts = ['latency', 'percent change'] as const;
const channels = ['four', 'none'] as const;

type Values = {
  mode: 'new' | 'edit';
  alert: (typeof alerts)[number];
  channels: (typeof channels)[number];
  loading: boolean;
  busy: boolean;
};

function Shown(props: Values): ReactElement {
  const none = props.channels === 'none';
  const [values, setValues] = useState({
    ...alertFormStart[props.alert],
    ...(none ? { channels: [] } : {}),
  });
  const [range, setRange] = useState('7d');
  const [step, setStep] = useState(0);
  const { title, chart } = alertFormChart(values);
  const kinds = text.message.kinds.filter(kind =>
    values.channels.some(id => alertFormChannelKinds[id] === kind.value),
  );
  return (
    <Sheet
      fill
      open
      onOpenChange={() => {}}
      title={props.mode === 'edit' ? text.edit.title(values.name) : text.new.title}
      description={text[props.mode].lede}
      labels={sheetLabels}
    >
      <AlertForm
        values={values}
        onValuesChange={patch => setValues({ ...values, ...patch })}
        metrics={alertFormMetrics}
        filters={alertFormFilters}
        directions={alertFormDirections}
        windows={alertFormWindowsFor(values)}
        severities={alertFormSeverities}
        step={step}
        onStepChange={setStep}
        errors={alertFormErrors(values)}
        windowHelp={alertFormWindowHelp(values)}
        chart={{ title, series: chart, range, ranges: alertFormRanges, onRangeChange: setRange }}
        channels={none ? [] : alertFormChannels}
        channelsLink={{ href: '#', children: text.hears.link }}
        message={
          kinds.length > 0
            ? {
                kinds,
                chat: {
                  ...alertFormMessage(values),
                  link: { href: '#', children: text.message.link },
                },
                payload: alertFormPayload(values),
                onCopySchema: () => {},
              }
            : undefined
        }
        review={alertFormReview(values)}
        loading={props.loading}
        busy={props.busy}
        labels={{
          steps: text.steps,
          progress: text.progress,
          cancel: text.cancel,
          back: text.backStep,
          next: text.next,
          submit: text[props.mode].submit,
          watch: text.watch,
          fires: { ...text.fires, value: text.fires.values[alertFormKind(values)] },
          chart: { ...dataBlockLabels(title), range: text.range },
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
        onCancel={() => {}}
        onSubmit={() => {}}
      />
    </Sheet>
  );
}

/**
 * Figma's New alert and Edit alert sheet: Condition, Channels, then Name and review. Next waits
 * on the first step while the value or the window is wrong.
 */
export const Form = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    mode: { type: 'radio', options: ['new', 'edit'], default: 'new' },
    alert: { type: 'radio', options: alerts, default: 'latency' },
    channels: { type: 'radio', options: channels, default: 'four' },
    loading: { type: 'boolean', default: false },
    busy: { type: 'boolean', default: false },
  }),
  render: values => <Shown key={Object.values(values).join('-')} {...values} />,
});
