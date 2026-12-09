import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Link } from '@graphql-hive/honeycomb-primitives';
import { ActivityFeed } from '../../../components/blocks/activity-feed/activity-feed';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { FilterRow } from '../../../components/filters/filter-row/filter-row';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import {
  activityFeedLabels,
  activityPage,
  activityPageFilters,
  activityPageFor,
  type ActivityPageFilter,
} from '../../../fixtures/activity-page';
import { attentionRows } from '../../../fixtures/attention';
import { filterRowLabels } from '../../../fixtures/labels';
import { FixtureShell } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Organization/Activity';

const states = [
  'default',
  'nothing needs attention',
  'nothing yet',
  'loading',
  'alerts off',
  'couldn’t load',
] as const;

type State = (typeof states)[number];

type Values = { state: State; filter: ActivityPageFilter };

const kinds = activityPageFilters.filter(filter => filter !== 'all');

// Figma gives Needs attention its own icon and leaves the chip's default on the other three.
const chipIcon = (filter: ActivityPageFilter) =>
  filter === 'needs attention' ? 'check-circle' : 'package';

function Activity({ state, filter: startFilter }: Values): ReactElement {
  const [filter, setFilter] = useState<ActivityPageFilter>(
    state === 'nothing needs attention'
      ? 'needs attention'
      : state === 'alerts off'
        ? 'alerts'
        : startFilter,
  );
  const [alertsOff, setAlertsOff] = useState(state === 'alerts off');
  const [retried, setRetried] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const quiet = state === 'nothing needs attention';
  const { attention, groups } = activityPageFor(filter);
  const off = alertsOff && filter === 'alerts';

  return (
    <FixtureShell scope="organization" startOn={{ section: 'Activity', page: 'Activity' }}>
      {chrome => (
        <PageArticle
          {...chrome}
          head={
            <PageHead
              titleKind="name"
              overline={activityPage.overline}
              title={activityPage.title}
              lede={activityPage.lede}
              loading={state === 'loading'}
            />
          }
          bar={
            <ControlsRow
              leading={
                <FilterRow
                  labels={filterRowLabels}
                  // The count beside Filter is how many things need attention, as Figma draws it.
                  count={quiet || state === 'nothing yet' ? undefined : attentionRows.length}
                  filters={
                    filter === 'all'
                      ? []
                      : [
                          {
                            id: 'kind',
                            name: activityPage.kind,
                            icon: chipIcon(filter),
                            value: activityPage.filters[filter],
                            onRemove: () => setFilter('all'),
                          },
                        ]
                  }
                  menu={{
                    kind: 'menu',
                    open: menuOpen,
                    onOpenChange: setMenuOpen,
                    content: (
                      <FilterMenu
                        label={filterRowLabels.row}
                        items={kinds.map(kind => ({
                          type: 'action',
                          id: kind,
                          label: activityPage.filters[kind],
                          current: kind === filter,
                          onSelect: () => {
                            setFilter(kind === filter ? 'all' : kind);
                            setMenuOpen(false);
                          },
                        }))}
                      />
                    ),
                  }}
                />
              }
              trailing={
                <Link kind="internal" href="#/profile/activity">
                  {activityPage.settings}
                </Link>
              }
            />
          }
        >
          <ActivityFeed
            state={
              state === 'loading'
                ? 'loading'
                : state === 'nothing yet'
                  ? 'empty'
                  : state === 'couldn’t load' && !retried
                    ? 'error'
                    : 'populated'
            }
            attention={quiet ? [] : attention}
            groups={quiet ? [] : groups}
            off={
              off
                ? {
                    message: activityPage.off.message,
                    action: { label: activityPage.off.turnOn, onClick: () => setAlertsOff(false) },
                  }
                : undefined
            }
            onRetry={() => setRetried(true)}
            labels={activityFeedLabels}
          />
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org activity, on Page / Article. The Filter button narrows the feed to one kind
 * of entry, and Turn Alerts on brings the alerts back from the off state.
 */
export const ActivityScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    filter: { type: 'radio', options: activityPageFilters, default: 'all' },
  }),
  render: values => <Activity key={`${values.state} ${values.filter}`} {...values} />,
});
