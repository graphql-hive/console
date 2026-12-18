import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Link, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { ActivityFeed } from '../../../components/blocks/activity-feed/activity-feed';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import {
  activityFeedLabels,
  activityPage,
  activityPageFilters,
  type ActivityPageFilter,
} from '../../../fixtures/activity-page';
import { nectar, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { ShellActivityDocument, toActivityPage } from '../../../fixtures/queries/activity';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Organization/Activity/Activity';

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

function Activity({ state, filter: startFilter }: Values): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const asked = useAnswer(ShellActivityDocument, { organizationSlug: organization });
  const [filter, setFilter] = useState<ActivityPageFilter>(
    state === 'nothing needs attention'
      ? 'needs attention'
      : state === 'alerts off'
        ? 'alerts'
        : startFilter,
  );
  const [alertsOff, setAlertsOff] = useState(state === 'alerts off');
  const [retried, setRetried] = useState(false);
  const quiet = state === 'nothing needs attention';
  const { attention, groups, needing } = toActivityPage(asked, filter, nectar.now);
  const off = alertsOff && filter === 'alerts';

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Activity', page: 'Activity' }}
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={organization}
              title={activityPage.title}
              lede={activityPage.lede}
              loading={state === 'loading'}
            />
          }
          bar={
            <ControlsRow
              leading={
                <SegmentedControl
                  aria-label={activityPage.kind}
                  value={filter}
                  onValueChange={value => setFilter(value as ActivityPageFilter)}
                  options={activityPageFilters.map(kind => ({
                    value: kind,
                    label: activityPage.filters[kind],
                    // How many things need attention, as Figma counts them beside Filter.
                    count:
                      kind === 'needs attention' && !quiet && state !== 'nothing yet' && needing > 0
                        ? needing
                        : undefined,
                  }))}
                />
              }
              trailing={
                <Link kind="internal" href="#">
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
                : state === 'nothing yet' ||
                    (filter === 'all' && attention.length === 0 && groups.length === 0)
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
 * Figma's Screen / Org activity, on Page / Article, with what nectar says happened in the
 * organization. The kind switch narrows the feed to one kind of entry, and Turn Alerts on brings
 * the alerts back from the off state.
 */
export const ActivityScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    filter: { type: 'radio', options: activityPageFilters, default: 'all' },
    ...sessionControls,
  }),
  render: ({ state, filter, ...session }) => (
    <Session {...session}>
      <Activity key={`${state} ${filter}`} state={state} filter={filter} />
    </Session>
  ),
});
