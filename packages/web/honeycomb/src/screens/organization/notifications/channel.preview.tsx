import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { FactsBlock } from '../../../components/blocks/facts-block/facts-block';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { ChannelManage } from '../../../components/blocks/notifications/channel-manage';
import { DeliveriesBlock } from '../../../components/blocks/notifications/deliveries-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { MenuEmptyState } from '../../../components/floating/menu/menu-panel';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { statsBlockLabels, toastLabels } from '../../../fixtures/labels';
import {
  callsCharts,
  channelFacts,
  channelManageLabels,
  channelPages,
  channelsText,
  deliveriesBlockLabels,
  failingDeliveries,
  healthyDeliveries,
  type ChannelHealth,
} from '../../../fixtures/notifications';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';
import { ChannelSheet, ChartBlock } from './notifications-state';

export const nav: NavPath = 'Screens/Organization/Notifications/Channel';

const states = [
  'failing',
  'healthy',
  'paused',
  'turned off by Hive',
  'no recent calls',
  'read only',
  'loading',
  'couldn’t load',
] as const;
const dialogs = ['none', 'edit', 'delete'] as const;
const tests = ['idle', 'sending', 'delivered', 'failed'] as const;

type TestState = (typeof tests)[number];
type Values = {
  state: (typeof states)[number];
  dialog: (typeof dialogs)[number];
  test: TestState;
  deliveryOpen: boolean;
};

const text = channelsText.channel;
const backHere = { children: text.back, href: '#' };
const healthOf: Partial<Record<Values['state'], ChannelHealth>> = {
  healthy: 'healthy',
  paused: 'paused',
  'turned off by Hive': 'off',
  'no recent calls': 'none',
};

export function Channel({
  state,
  dialog,
  test,
  deliveryOpen,
  backLink,
}: Values & { backLink?: FixtureLink }): ReactElement {
  const back = { ...backHere, ...backLink };
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const [health, setHealth] = useState<ChannelHealth>(healthOf[state] ?? 'failing');
  const [openId, setOpenId] = useState<string | undefined>(deliveryOpen ? '1' : undefined);
  const [testing, setTesting] = useState<TestState>(test);
  const [editing, setEditing] = useState(dialog === 'edit');
  const [deleting, setDeleting] = useState(dialog === 'delete');

  const page = channelPages[health];
  const readOnly = state === 'read only';
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const none = health === 'none';

  if (failed) {
    return (
      <FixtureShell scope="organization" startOn={{ section: 'Notifications', page: 'Channels' }}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                titleKind="statement"
                back={back}
                overline={text.failed.overline}
                title={text.failed.title}
              />
            }
          >
            <MenuEmptyState
              icon="warning"
              title={text.failed.error}
              action={{ label: text.retry, onClick: () => setRetried(true) }}
            >
              {text.errorBody}
            </MenuEmptyState>
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  return (
    <FixtureShell
      scope="organization"
      startOn={{ section: 'Notifications', page: 'Channels' }}
      // Edit waits for the channel, like Manage.
      action={
        loading
          ? undefined
          : readOnly
            ? {
                label: text.edit,
                disabled: true,
                disabledReason: channelsText.cantEdit,
                onClick: () => {},
              }
            : { label: text.edit, onClick: () => setEditing(true) }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="statement"
              back={back}
              overline={loading ? text.failed.overline : text.overline}
              title={page.title}
              lede={page.lede}
              loading={loading}
            />
          }
          aside={
            <Stack gap={4}>
              <FactsBlock
                state={loading ? 'loading' : 'default'}
                facts={channelFacts(page.status, readOnly)}
                labels={{ title: text.about }}
              />
              {loading || readOnly ? null : (
                <ChannelManage
                  sending={page.sending}
                  onSendingChange={on => {
                    // Turning it back on puts it where its deliveries say it is.
                    setHealth(on ? (page.failing ? 'failing' : 'healthy') : 'paused');
                    toasts.add({ tone: 'success', title: on ? text.resumed : text.paused });
                  }}
                  description={page.sendingDescription}
                  test={{
                    state: testing,
                    result:
                      testing === 'delivered'
                        ? text.tested.delivered
                        : testing === 'failed'
                          ? text.tested.failed
                          : undefined,
                    onTest: () => {
                      setTesting('sending');
                      window.setTimeout(
                        () => setTesting(page.failing ? 'failed' : 'delivered'),
                        900,
                      );
                    },
                  }}
                  onDelete={() => setDeleting(true)}
                  labels={channelManageLabels}
                />
              )}
            </Stack>
          }
        >
          {/* Figma sets the numbers and the chart 16px apart, and the log 40px under them. */}
          <Stack gap={10}>
            <Stack gap={4}>
              <StatsBlock
                state={loading ? 'loading' : 'populated'}
                items={page.stats}
                labels={statsBlockLabels(text.stats)}
              />
              {none ? null : (
                <ChartBlock
                  title={text.chart}
                  loading={loading}
                  chart={page.failing ? callsCharts.failing : callsCharts.healthy}
                />
              )}
            </Stack>
            <DeliveriesBlock
              kind="channel"
              state={loading ? 'loading' : 'populated'}
              deliveries={none ? [] : page.failing ? failingDeliveries : healthyDeliveries}
              empty={{ message: text.none }}
              openId={openId}
              onOpenChange={setOpenId}
              labels={deliveriesBlockLabels('channel')}
            />
          </Stack>
          <ChannelSheet
            open={editing}
            onOpenChange={setEditing}
            preset="edit"
            onSaved={() => {
              setEditing(false);
              toasts.add({ tone: 'success', title: channelsText.form.save.done });
            }}
          />
          <ConfirmDialog
            open={deleting}
            title={text.delete.title}
            labels={{ cancel: channelsText.form.cancel, confirm: text.delete.submit }}
            onCancel={() => setDeleting(false)}
            onConfirm={() => {
              setDeleting(false);
              toasts.add({ tone: 'success', title: text.delete.done });
            }}
          >
            {text.delete.body}
          </ConfirmDialog>
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Notification channel, on Page / Wide with About this channel and Manage in the
 * aside. The Sending switch pauses and resumes, Send a test shows what the channel answered, a
 * delivery opens what Hive sent, Edit opens the sheet and Delete asks first.
 */
export const ChannelScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'failing' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    test: { type: 'radio', options: tests, default: 'idle' },
    deliveryOpen: { type: 'boolean', default: false },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Channel
        key={`${values.state} ${values.dialog} ${values.test} ${values.deliveryOpen}`}
        {...values}
      />
    </ToastProvider>
  ),
});
