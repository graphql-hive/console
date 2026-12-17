import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button, Popover, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { AuditLogExport } from '../../../../components/blocks/audit-log-export/audit-log-export';
import { AuditLogBlock } from '../../../../components/blocks/audit-log/audit-log-block';
import { NoAccessBlock } from '../../../../components/blocks/no-access-block/no-access-block';
import { FilterRow } from '../../../../components/filters/filter-row/filter-row';
import { ControlsRow } from '../../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { auditLogBlockLabels, auditLogPage } from '../../../../fixtures/audit-log';
import { fromShortDateText, toShortDateText } from '../../../../fixtures/dates';
import {
  auditExportLabels,
  dateRangeCalendarLabels,
  filterRowLabels,
  toastLabels,
} from '../../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../../fixtures/nectar';
import {
  AuditLogAccessDocument,
  AuditLogDocument,
  ExportAuditLogDocument,
  toAuditEvents,
} from '../../../../fixtures/queries/audit-log';
import { lastWeek } from '../../../../fixtures/queries/format';
import { FixtureShell, useScreenOrganization } from '../../../fixture-shell';
import { auditLogPreviewStyles as styles } from './audit-log.preview.css';

export const nav: NavPath = 'Screens/Organization/Activity/AuditLog';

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

const day = 24 * 3_600_000;

type ExportProps = {
  organization: string;
  onCancel: () => void;
  /** Given the days to export, first and last. */
  onExport: (from: Date, to: Date) => void;
};

function Export({ organization, onCancel, onExport }: ExportProps): ReactElement {
  const today = nectar.now;
  const [range, setRange] = useState('7d');
  const [from, setFrom] = useState(toShortDateText(new Date(today.getTime() - 7 * day)));
  const [to, setTo] = useState(toShortDateText(today));
  const custom = range === 'custom';
  const missing = (value: string) =>
    value.trim() === '' ? auditExportLabels.dateMissing : undefined;

  return (
    <AuditLogExport
      title={auditExportLabels.title}
      subtitle={auditExportLabels.subtitle(organization)}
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
      onSubmit={() =>
        onExport(
          range === 'custom'
            ? (fromShortDateText(from) ?? today)
            : range === 'month'
              ? new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))
              : new Date(today.getTime() - (range === '30d' ? 30 : 7) * day),
          range === 'custom' ? (fromShortDateText(to) ?? today) : today,
        )
      }
    />
  );
}

export function AuditLog({ state }: { state: State }): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const access = useAnswer(AuditLogAccessDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const noAccess = state === 'no access' || access?.viewerCanExportAuditLogs === false;
  const [exporting, setExporting] = useState(state === 'export open');
  const [eventFilter, setEventFilter] = useState(state === 'nothing matches');
  const [shown, setShown] = useState(10);
  const [retried, setRetried] = useState(false);
  const toasts = useToast();
  const week = lastWeek(nectar.now);
  const asked = useAnswer(AuditLogDocument, {
    organizationSlug: organization,
    first: shown,
    filter: {
      startDate: week.from,
      endDate: week.to,
      // The one event filter Figma draws.
      eventTypes: eventFilter ? ['ROLE_DELETED'] : undefined,
    },
  });
  const events = toAuditEvents(asked, nectar.now);
  const more = asked?.organizationBySlug?.auditLog.pageInfo.hasNextPage === true;
  const [openId, setOpenId] = useState(state === 'event open' ? events[0]?.id : undefined);

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Activity', page: 'Audit Log' }}
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={auditLogPage.overline}
              title={auditLogPage.title}
              lede={auditLogPage.lede(organization)}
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
                      organization={organization}
                      onCancel={() => setExporting(false)}
                      onExport={(from, to) => {
                        const refused = send(ExportAuditLogDocument, {
                          input: {
                            selector: { organizationSlug: organization },
                            filter: { startDate: from.toISOString(), endDate: to.toISOString() },
                          },
                        });
                        setExporting(false);
                        toasts.add(
                          refused
                            ? { tone: 'danger', title: refused }
                            : { tone: 'success', title: auditLogPage.exported },
                        );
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
                onLoadMore={more ? () => setShown(count => count + 10) : undefined}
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
 * Figma's Screen / Audit log, on Page / Wide, with the last seven days of what nectar recorded,
 * including what was changed on other screens. A row opens its event's details under it, and
 * Export opens the export panel under the button.
 */
export const AuditLogScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <AuditLog key={state} state={state} />
      </ToastProvider>
    </Session>
  ),
});
