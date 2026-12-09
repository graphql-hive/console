import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button, Popover } from '@graphql-hive/honeycomb-primitives';
import { AuditLogExport } from '../../../components/blocks/audit-log-export/audit-log-export';
import { AuditLogBlock } from '../../../components/blocks/audit-log/audit-log-block';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { FilterRow } from '../../../components/filters/filter-row/filter-row';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import {
  auditLogBlockLabels,
  auditLogEvents,
  auditLogOlder,
  auditLogPage,
} from '../../../fixtures/audit-log';
import { fromShortDateText, toShortDateText } from '../../../fixtures/dates';
import {
  auditExportLabels,
  dateRangeCalendarLabels,
  filterRowLabels,
  toastLabels,
} from '../../../fixtures/labels';
import { FixtureShell } from '../../fixture-shell';
import { auditLogPreviewStyles as styles } from './audit-log.preview.css';

export const nav: NavPath = 'Screens/Organization/AuditLog';

const states = [
  'default',
  'event open',
  'nothing matches',
  'export open',
  'loading',
  'couldn’t load',
  'no access',
] as const;

type State = (typeof states)[number];

const calendar = {
  labels: dateRangeCalendarLabels,
  pickLabel: auditExportLabels.pickOnCalendar,
  toDay: fromShortDateText,
  toText: toShortDateText,
};

type ExportProps = { onCancel: () => void; onExported: () => void };

function Export({ onCancel, onExported }: ExportProps): ReactElement {
  const [range, setRange] = useState('7d');
  const [from, setFrom] = useState('1 Dec 2026');
  const [to, setTo] = useState('9 Dec 2026');
  const custom = range === 'custom';
  const missing = (value: string) =>
    value.trim() === '' ? auditExportLabels.dateMissing : undefined;

  return (
    <AuditLogExport
      title={auditExportLabels.title}
      subtitle={auditExportLabels.subtitle('acme')}
      range={{
        label: auditExportLabels.range,
        value: range,
        onValueChange: setRange,
        options: auditExportLabels.ranges,
      }}
      dates={
        custom
          ? {
              from: {
                label: auditExportLabels.from,
                value: from,
                onValueChange: setFrom,
                error: missing(from),
              },
              to: {
                label: auditExportLabels.to,
                value: to,
                onValueChange: setTo,
                error: missing(to),
              },
              calendar,
            }
          : undefined
      }
      hint={auditExportLabels.hint}
      labels={auditExportLabels.labels}
      disabled={custom && (from.trim() === '' || to.trim() === '')}
      onCancel={onCancel}
      onSubmit={onExported}
    />
  );
}

export function AuditLog({ state }: { state: State }): ReactElement {
  const [openId, setOpenId] = useState(state === 'event open' ? auditLogEvents[0]?.id : undefined);
  const [exporting, setExporting] = useState(state === 'export open');
  const [eventFilter, setEventFilter] = useState(state === 'nothing matches');
  const [older, setOlder] = useState(false);
  const [retried, setRetried] = useState(false);
  const toasts = useToast();
  const events = eventFilter ? [] : older ? [...auditLogEvents, ...auditLogOlder] : auditLogEvents;
  const noAccess = state === 'no access';

  return (
    <FixtureShell scope="organization" startOn={{ section: 'Activity', page: 'Audit Log' }}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={auditLogPage.overline}
              title={auditLogPage.title}
              lede={auditLogPage.lede('acme')}
              loading={state === 'loading'}
            />
          }
        >
          {noAccess ? (
            <NoAccessBlock labels={auditLogPage.noAccess} />
          ) : (
            <div className={styles.log}>
              <ControlsRow
                leading={
                  <FilterRow
                    labels={filterRowLabels}
                    filters={[
                      {
                        id: 'range',
                        name: auditLogPage.range.name,
                        icon: 'calendar-blank',
                        value: auditLogPage.range.value,
                        // The date range menu comes with the page's filters in the app.
                        panel: { kind: 'menu', content: null, open: false },
                      },
                      ...(eventFilter
                        ? [
                            {
                              id: 'event',
                              name: auditLogPage.eventFilter.name,
                              value: auditLogPage.eventFilter.value,
                              onRemove: () => setEventFilter(false),
                            },
                          ]
                        : []),
                    ]}
                  />
                }
                trailing={
                  <Popover
                    kind="panel"
                    label={auditExportLabels.title}
                    align="end"
                    open={exporting}
                    onOpenChange={setExporting}
                    trigger={
                      <Button variant="secondary" size="sm">
                        {auditLogPage.export}
                      </Button>
                    }
                  >
                    <Export
                      onCancel={() => setExporting(false)}
                      onExported={() => {
                        setExporting(false);
                        toasts.add({ tone: 'success', title: auditLogPage.exported });
                      }}
                    />
                  </Popover>
                }
              />
              <AuditLogBlock
                state={
                  state === 'loading'
                    ? 'loading'
                    : state === 'couldn’t load' && !retried
                      ? 'error'
                      : 'populated'
                }
                events={events}
                openId={openId}
                onOpenChange={setOpenId}
                count={events.length > 0 ? auditLogPage.count(events.length) : undefined}
                onLoadMore={events.length > 0 && !older ? () => setOlder(true) : undefined}
                onRetry={() => setRetried(true)}
                labels={auditLogBlockLabels}
              />
            </div>
          )}
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Audit log, on Page / Wide. A row opens its event's details under it, and
 * Export opens the export panel under the button.
 */
export const AuditLogScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <AuditLog key={values.state} state={values.state} />
    </ToastProvider>
  ),
});
