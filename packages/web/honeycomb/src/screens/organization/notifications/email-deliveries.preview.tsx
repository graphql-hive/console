import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { DeliveriesBlock } from '../../../components/blocks/notifications/deliveries-block';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { statsBlockLabels } from '../../../fixtures/labels';
import { nectar, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { deliveriesBlockLabels, emailStatItems, emailsText } from '../../../fixtures/notifications';
import {
  EmailDeliveriesDocument,
  NotificationsAccessDocument,
  recently,
  toEmailsPage,
} from '../../../fixtures/queries/notifications';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { ChartBlock } from './notifications-state';

export const nav: NavPath = 'Screens/Organization/Notifications/EmailDeliveries';

const states = [
  'default',
  'details open',
  'limited',
  'none',
  'unavailable',
  'loading',
  'no access',
] as const;

type Values = { state: (typeof states)[number] };

const text = emailsText;
const labels = deliveriesBlockLabels('email');

export function EmailDeliveries({ state }: Values): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const may = useAnswer(NotificationsAccessDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const [limit, setLimit] = useState(50);
  const page = toEmailsPage(
    useAnswer(EmailDeliveriesDocument, {
      organizationSlug: organization,
      ...recently(nectar.now),
      limit,
    }),
    nectar.now,
  );
  const [openId, setOpenId] = useState<string | undefined>(
    state === 'details open' ? '1' : undefined,
  );
  const [loadingMore, setLoadingMore] = useState(false);
  const noAccess = state === 'no access' || may?.viewerCanSeeEmailDeliveries === false;
  // Nectar already leaves out what the viewer may not see. The state narrows it to invitations.
  const limited = state === 'limited' || may?.viewerEmailDeliveryVisibility.isLimited === true;
  const loading = state === 'loading';
  const unavailable = state === 'unavailable';
  const none = state === 'none' || (!unavailable && page.deliveries.length === 0);
  const rows =
    state === 'limited'
      ? page.deliveries.filter(row => row.event === 'Invitation')
      : none || unavailable
        ? []
        : page.deliveries;
  const total = state === 'limited' ? rows.length : page.total;

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Notifications', page: 'Email Deliveries' }}
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={text.overline}
              title={text.title}
              lede={text.lede}
            />
          }
        >
          {noAccess ? (
            <NoAccessBlock labels={{ title: labels.title, message: text.noAccess }} />
          ) : (
            <>
              {limited ? <Banner tone="info">{text.limited}</Banner> : null}
              {unavailable ? <Banner tone="danger">{text.unavailable}</Banner> : null}
              {/* Figma sets the numbers and the chart 24px apart, inside the layout's 48px rhythm. */}
              <Stack gap={6}>
                <StatsBlock
                  state={loading ? 'loading' : 'populated'}
                  items={
                    unavailable
                      ? emailStatItems.unavailable
                      : state === 'none'
                        ? emailStatItems.none
                        : page.stats
                  }
                  labels={statsBlockLabels(text.stats)}
                />
                {none || unavailable || !page.chart ? null : (
                  <ChartBlock title={text.chart} loading={loading} chart={page.chart} />
                )}
              </Stack>
              <DeliveriesBlock
                kind="email"
                state={loading ? 'loading' : 'populated'}
                deliveries={rows}
                empty={unavailable ? { message: text.unavailableLog } : text.none}
                openId={openId}
                onOpenChange={setOpenId}
                showing={rows.length > 0 ? text.showing(rows.length, total) : undefined}
                loadingMore={loadingMore}
                onLoadMore={
                  rows.length < total
                    ? () => {
                        setLoadingMore(true);
                        window.setTimeout(() => {
                          setLimit(limit + 50);
                          setLoadingMore(false);
                        }, 900);
                      }
                    : undefined
                }
                labels={labels}
              />
            </>
          )}
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Email deliveries, on Page / Wide: the emails nectar says Hive sent in the last
 * 72 hours. A row opens what Hive sent. `limited` shows only the kinds of email this person may
 * see, as nectar does by itself for a member who may see only some.
 */
export const EmailDeliveriesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <EmailDeliveries key={state} state={state} />
    </Session>
  ),
});
