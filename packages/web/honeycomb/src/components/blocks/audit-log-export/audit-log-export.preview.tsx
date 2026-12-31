import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button, Popover } from '@graphql-hive/honeycomb-primitives';
import { fromShortDateText, today, toShortDateText } from '../../../fixtures/dates';
import { auditExportLabels, dateRangeCalendarLabels } from '../../../fixtures/labels';
import { AuditLogExport } from './audit-log-export';
import { filterPanelPreviewStyles } from '../../filters/filter-panel/filter-panel.preview.css';

export const nav: NavPath = 'Blocks/AuditLogExport';

const noop = () => undefined;
const text = auditExportLabels;
const calendar = {
  labels: dateRangeCalendarLabels,
  pickLabel: text.pickOnCalendar,
  toDay: fromShortDateText,
  toText: toShortDateText,
};

type AuditExportProps = {
  start?: string;
  hint?: boolean;
  onCancel?: () => void;
  onExported?: () => void;
};

// Figma's Audit log export: the range presets, with the two dates when Custom is chosen.
function AuditExport({
  start = 'custom',
  hint = true,
  onCancel = noop,
  onExported = noop,
}: AuditExportProps): ReactElement {
  const [range, setRange] = useState(start);
  const [from, setFrom] = useState(
    toShortDateText(new Date(today.getFullYear(), today.getMonth(), 1)),
  );
  const [to, setTo] = useState(toShortDateText(today));
  const custom = range === 'custom';
  const missing = (value: string) => (value.trim() === '' ? text.dateMissing : undefined);

  return (
    <AuditLogExport
      title={text.title}
      subtitle={text.subtitle('acme')}
      range={{ label: text.range, value: range, onValueChange: setRange, options: text.ranges }}
      dates={
        custom
          ? {
              from: { label: text.from, value: from, onValueChange: setFrom, error: missing(from) },
              to: { label: text.to, value: to, onValueChange: setTo, error: missing(to) },
              calendar,
            }
          : undefined
      }
      hint={hint ? text.hint : undefined}
      labels={text.labels}
      disabled={custom && (from.trim() === '' || to.trim() === '')}
      onCancel={onCancel}
      onSubmit={onExported}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    range: { type: 'radio', options: text.ranges.map(option => option.value), default: 'custom' },
    hint: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={filterPanelPreviewStyles.page}>
      <div className={filterPanelPreviewStyles.surface}>
        <AuditExport key={values.range} start={values.range} hint={values.hint} />
      </div>
    </div>
  ),
});

function Opened(): ReactElement {
  const [open, setOpen] = useState(false);
  const [exported, setExported] = useState(0);
  return (
    <Popover
      kind="panel"
      label={text.title}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="secondary" icon="upload-simple">
          {exported ? `Export audit log (${exported} started)` : 'Export audit log'}
        </Button>
      }
    >
      <AuditExport
        onCancel={() => setOpen(false)}
        onExported={() => {
          setExported(exported + 1);
          setOpen(false);
        }}
      />
    </Popover>
  );
}

/** Opened from a button, as the app opens it from the Exports block or the Audit log page. */
export const InAPopover = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <Opened />
  </div>
));

export const EdgeContent = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <div className={filterPanelPreviewStyles.surface}>
      <AuditLogExport
        title="Export the audit log of acme-storefront-platform-engineering"
        subtitle="A CSV of every recorded action in acme-storefront-platform-engineering, one row per action, with who did it and when."
        range={{
          label: text.range,
          value: 'custom',
          onValueChange: noop,
          options: text.ranges,
        }}
        dates={{
          from: { label: text.from, value: '', onValueChange: noop, error: text.dateMissing },
          to: {
            label: text.to,
            value: toShortDateText(today),
            onValueChange: noop,
            error: 'This is before the From date, so the range is empty.',
          },
          calendar,
        }}
        hint="We’ll also email you the link, and the file stays downloadable from the Exports block for 7 days."
        labels={{ cancel: 'Cancel', submit: 'Export CSV and email me the link' }}
        disabled
        onCancel={noop}
        onSubmit={noop}
      />
    </div>
  </div>
));
