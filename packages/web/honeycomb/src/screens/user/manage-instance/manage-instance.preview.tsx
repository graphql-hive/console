import { useEffect, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { InstanceOperationsBlock } from '../../../components/blocks/instance/instance-operations-block';
import { InstanceOrganizationsBlock } from '../../../components/blocks/instance/instance-organizations-block';
import { InstanceTotalsBlock } from '../../../components/blocks/instance/instance-totals-block';
import type { TableSort } from '../../../components/data/table/table';
import {
  DateRangeMenu,
  type DateRangeText,
} from '../../../components/filters/date-range-menu/date-range-menu';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { FilterRow } from '../../../components/filters/filter-row/filter-row';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { NotHere } from '../../../components/layouts/not-here/not-here';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import {
  oldestDay,
  rangeErrors,
  rangeLabel,
  rangesFor,
  toDateText,
  toDay,
  today,
} from '../../../fixtures/dates';
import {
  clearLabel,
  closeLabel,
  dateRangeCalendarLabels,
  dateRangeMenuLabels,
  filterRowLabels,
  notHereText,
  showMore,
  toastLabels,
} from '../../../fixtures/labels';
import {
  collectedOperationsChart,
  formatCount,
  instanceFilters,
  instanceOperationsLabels,
  instanceOrganizations,
  instanceOrganizationsApart,
  instanceOrganizationsLabels,
  instanceTotals,
  instanceTotalsLabels,
  overDays,
  rangeDays,
  manageInstance as text,
  type InstanceCount,
  type InstanceOrganizationFixture,
} from '../../../fixtures/manage-instance';
import { FixtureShell } from '../../fixture-shell';

export const nav: NavPath = 'Screens/User/ManageInstance';

const states = [
  'default',
  'nothing matches',
  'loading',
  'couldn’t load',
  'not an instance admin',
] as const;

type State = (typeof states)[number];

const week: DateRangeText = { from: 'now-7d', to: 'now' };

// As many rows as the app shows on one page of this table.
const PAGE = 20;

// How long the previews take to answer a change of period or filter.
const ANSWER_MS = 600;

const startingSort: TableSort = { key: 'collectedOperations', direction: 'desc' };

const sorted = (
  organizations: readonly InstanceOrganizationFixture[],
  { key, direction }: TableSort,
): InstanceOrganizationFixture[] => {
  const flip = direction === 'asc' ? 1 : -1;
  return [...organizations].sort((a, b) =>
    key === 'name'
      ? flip * a.name.localeCompare(b.name)
      : flip * (a[key as InstanceCount] - b[key as InstanceCount]) || a.name.localeCompare(b.name),
  );
};

type InstanceProps = { state: State; onClose?: () => void };

export function ManageInstance({ state, onClose }: InstanceProps): ReactElement {
  const toasts = useToast();
  const [on, setOn] = useState<readonly InstanceCount[]>(
    state === 'nothing matches' ? ['persistedOperations', 'collectedOperations'] : [],
  );
  const [range, setRange] = useState(week);
  const [rangeQuery, setRangeQuery] = useState('');
  const [dateOpen, setDateOpen] = useState(false);
  const [sort, setSort] = useState(startingSort);
  const [shown, setShown] = useState(PAGE);
  const [answering, setAnswering] = useState(false);
  const [retried, setRetried] = useState(false);

  useEffect(() => {
    if (!answering) {
      return;
    }
    const timer = setTimeout(() => setAnswering(false), ANSWER_MS);
    return () => clearTimeout(timer);
  }, [answering]);

  // Totals, the chart and the table come from one request, so they load and fail together.
  const ask = () => {
    setAnswering(true);
    setShown(PAGE);
  };

  const loading = state === 'loading' || answering;
  const failed = state === 'couldn’t load' && !retried;
  const days = rangeDays(range);
  const period = rangeLabel(range).toLowerCase();
  const all = state === 'nothing matches' ? instanceOrganizationsApart : instanceOrganizations;
  const matching = all
    .map(organization => overDays(organization, days))
    .filter(organization => on.every(count => organization[count] > 0));
  const total = (count: InstanceCount) =>
    matching.reduce((sum, organization) => sum + organization[count], 0);
  const rows = sorted(matching, sort).slice(0, shown);

  return (
    <PageWide
      close={{
        label: closeLabel,
        onClick: onClose ?? (() => toasts.add({ title: text.closed })),
      }}
      head={
        <PageHead titleKind="name" overline={text.overline} title={text.title} lede={text.lede} />
      }
      bar={
        <ControlsRow
          leading={
            <FilterRow
              labels={filterRowLabels}
              count={on.length > 0 ? on.length : undefined}
              menu={{
                kind: 'menu',
                content: (
                  <FilterMenu
                    label={filterRowLabels.row}
                    items={instanceFilters.map(filter => ({
                      type: 'toggle' as const,
                      id: filter.id,
                      label: filter.label,
                      checked: on.includes(filter.id),
                      onCheckedChange: (checked: boolean) => {
                        setOn(
                          checked ? [...on, filter.id] : on.filter(count => count !== filter.id),
                        );
                        ask();
                      },
                    }))}
                  />
                ),
              }}
              filters={[
                {
                  id: 'period',
                  name: text.period,
                  icon: 'calendar-blank',
                  value: rangeLabel(range),
                  panel: {
                    open: dateOpen,
                    onOpenChange: setDateOpen,
                    content: (
                      <DateRangeMenu
                        labels={dateRangeMenuLabels}
                        value={range}
                        onValueChange={next => {
                          setRange(next);
                          setDateOpen(false);
                          ask();
                        }}
                        options={rangesFor(rangeQuery)}
                        search={{
                          label: text.rangesSearch,
                          placeholder: text.rangesSearch,
                          clearLabel,
                          value: rangeQuery,
                          onValueChange: setRangeQuery,
                        }}
                        empty={text.rangesEmpty}
                        validate={rangeErrors}
                        calendar={{
                          labels: dateRangeCalendarLabels,
                          min: oldestDay,
                          max: today,
                          toDay,
                          toText: toDateText,
                        }}
                      />
                    ),
                  },
                },
              ]}
            />
          }
        />
      }
    >
      {failed ? (
        <DataBlock
          variant="panel"
          label={text.couldNotLoad.title}
          state="error"
          labels={text.couldNotLoad}
          onRetry={() => {
            setRetried(true);
            ask();
          }}
        />
      ) : (
        <>
          <InstanceTotalsBlock
            state={loading ? 'loading' : 'populated'}
            period={period}
            items={instanceTotals.map(stat => ({
              label: stat.label,
              value: formatCount(stat.id === 'organizations' ? matching.length : total(stat.id)),
            }))}
            labels={instanceTotalsLabels}
          />
          <InstanceOperationsBlock
            state={loading ? 'loading' : 'populated'}
            period={period}
            chart={collectedOperationsChart(total('collectedOperations'), days, period)}
            labels={instanceOperationsLabels}
          />
          <InstanceOrganizationsBlock
            state={loading ? 'loading' : 'populated'}
            total={formatCount(matching.length)}
            organizations={rows.map(organization => ({
              id: organization.id,
              name: organization.name,
              owner: organization.owner,
              users: formatCount(organization.users),
              projects: formatCount(organization.projects),
              targets: formatCount(organization.targets),
              schemaPushes: formatCount(organization.schemaPushes),
              persistedOperations: formatCount(organization.persistedOperations),
              collectedOperations: formatCount(organization.collectedOperations),
            }))}
            sort={sort}
            onSortChange={next => {
              setSort(next);
              setShown(PAGE);
            }}
            onCopyId={organization =>
              toasts.add({ tone: 'success', title: text.copied(organization.name) })
            }
            tableFooter={
              matching.length > PAGE
                ? {
                    text: showMore.showing(rows.length, matching.length),
                    action:
                      rows.length < matching.length
                        ? {
                            label: showMore.more(Math.min(PAGE, matching.length - rows.length)),
                            onClick: () => setShown(shown + PAGE),
                          }
                        : undefined,
                  }
                : undefined
            }
            labels={instanceOrganizationsLabels}
          />
        </>
      )}
    </PageWide>
  );
}

// Anyone else gets the ordinary page-not-found page, in the organization they were last in.
function NotAnAdmin(): ReactElement {
  return (
    <FixtureShell scope="target">
      {({ toolbar }) => (
        <PageWide toolbar={toolbar}>
          <NotHere
            title={notHereText.page.title}
            lede={notHereText.page.lede}
            actions={notHereText.page.actions.map(label => ({ label, onClick: () => {} }))}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Manage instance, on Page / Wide with no Header or Sidebar: Close and Escape go
 * back to where the person came from. Filter narrows the organizations, and the totals, the chart
 * and the table follow it and the period.
 */
export const ManageInstanceScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
  }),
  render: values =>
    values.state === 'not an instance admin' ? (
      <NotAnAdmin />
    ) : (
      <ToastProvider labels={toastLabels}>
        <ManageInstance key={values.state} state={values.state} />
      </ToastProvider>
    ),
});
