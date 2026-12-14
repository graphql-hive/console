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
import {
  deliveriesBlockLabels,
  emailDeliveries,
  emailsChart,
  emailStatItems,
  emailsText,
} from '../../../fixtures/notifications';
import { FixtureShell } from '../../fixture-shell';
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
  const [openId, setOpenId] = useState<string | undefined>(
    state === 'details open' ? '3' : undefined,
  );
  const [loadingMore, setLoadingMore] = useState(false);
  const limited = state === 'limited';
  const loading = state === 'loading';
  const unavailable = state === 'unavailable';
  const none = state === 'none';
  const rows = limited
    ? emailDeliveries.filter(row => row.event === 'Invitation')
    : none || unavailable
      ? []
      : emailDeliveries;

  return (
    <FixtureShell
      scope="organization"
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
          {state === 'no access' ? (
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
                    emailStatItems[
                      limited ? 'limited' : none ? 'none' : unavailable ? 'unavailable' : 'all'
                    ]
                  }
                  labels={statsBlockLabels(text.stats)}
                />
                {none || unavailable ? null : (
                  <ChartBlock title={text.chart} loading={loading} chart={emailsChart} />
                )}
              </Stack>
              <DeliveriesBlock
                kind="email"
                state={loading ? 'loading' : 'populated'}
                deliveries={rows}
                empty={unavailable ? { message: text.unavailableLog } : text.none}
                openId={openId}
                onOpenChange={setOpenId}
                showing={text.showing(rows.length, limited ? 31 : 46)}
                loadingMore={loadingMore}
                onLoadMore={() => {
                  setLoadingMore(true);
                  window.setTimeout(() => setLoadingMore(false), 900);
                }}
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
 * Figma's Screen / Email deliveries, on Page / Wide: the emails Hive sent in the last 72 hours. A
 * row opens what Hive sent. `limited` shows only the kinds of email this person may see.
 */
export const EmailDeliveriesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
  }),
  render: values => <EmailDeliveries key={values.state} {...values} />,
});
