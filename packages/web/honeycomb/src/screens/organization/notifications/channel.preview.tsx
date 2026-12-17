import { useRef, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { MenuEmptyState, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { FactsBlock } from '../../../components/blocks/facts-block/facts-block';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { ChannelManage } from '../../../components/blocks/notifications/channel-manage';
import { DeliveriesBlock } from '../../../components/blocks/notifications/deliveries-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { statsBlockLabels, toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  channelManageLabels,
  channelsText,
  deliveriesBlockLabels,
  type ChannelHealth,
} from '../../../fixtures/notifications';
import {
  DeleteNotificationChannelDocument,
  destinationInput,
  NotificationChannelDocument,
  NotificationChannelsDocument,
  NotificationsAccessDocument,
  PauseChannelDocument,
  recently,
  ResumeChannelDocument,
  TestChannelDocument,
  toChannelHealths,
  toChannelPage,
  toProjectOptions,
  UpdateChannelDocument,
  UpdateChannelProjectsDocument,
} from '../../../fixtures/queries/notifications';
import { FixtureShell, useScreenOrganization, type FixtureLink } from '../../fixture-shell';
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
  channelId,
  backLink,
  onDeleted,
}: Values & {
  /** The channel to open. Without it, the first one that is where `state` says: failing, paused. */
  channelId?: string;
  backLink?: FixtureLink;
  onDeleted?: () => void;
}): ReactElement {
  const back = { ...backHere, ...backLink };
  const toasts = useToast();
  const { organization, shell } = useScreenOrganization();
  const recent = recently(nectar.now);
  const access = useAnswer(NotificationsAccessDocument, { organizationSlug: organization });
  const listed = toChannelHealths(
    useAnswer(NotificationChannelsDocument, {
      organizationSlug: organization,
      period: recent.period,
    }),
  );
  const wanted: ChannelHealth = healthOf[state] ?? 'failing';
  // Held, so the page stays on its channel when pausing it moves it to another state.
  const id = useRef(
    channelId ?? (listed.find(entry => entry.health === wanted) ?? listed[0])?.id ?? '',
  ).current;
  const [retried, setRetried] = useState(false);
  const [openId, setOpenId] = useState<string | undefined>(deliveryOpen ? '1' : undefined);
  const [testing, setTesting] = useState<TestState>(test);
  const [answered, setAnswered] = useState<string>();
  const [editing, setEditing] = useState(dialog === 'edit');
  const [deleting, setDeleting] = useState(dialog === 'delete');

  const page = toChannelPage(
    useAnswer(NotificationChannelDocument, {
      organizationSlug: organization,
      channelId: id,
      ...recent,
    }),
    access?.organizationBySlug?.projects,
    nectar.now,
    state === 'read only',
  );
  const readOnly = state === 'read only' || page?.canModify === false;
  const loading = state === 'loading';
  const failed = (state === 'couldn’t load' && !retried) || !page;

  if (failed) {
    return (
      <FixtureShell
        scope="organization"
        {...shell}
        startOn={{ section: 'Notifications', page: 'Channels' }}
      >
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

  const { name } = page;
  const said = (title: string, refused?: string) =>
    toasts.add(refused ? { tone: 'danger', title: refused } : { tone: 'success', title });

  return (
    <FixtureShell
      scope="organization"
      {...shell}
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
              overline={loading ? text.failed.overline : page.overline}
              title={page.title}
              lede={page.lede}
              loading={loading}
            />
          }
          aside={
            <Stack gap={4}>
              <FactsBlock
                state={loading ? 'loading' : 'default'}
                facts={page.facts}
                labels={{ title: text.about }}
              />
              {loading || readOnly ? null : (
                <ChannelManage
                  sending={page.sending}
                  onSendingChange={on =>
                    said(
                      on ? `${name} is sending again` : `${name} paused`,
                      on
                        ? send(ResumeChannelDocument, { input: { channelId: id } })
                        : send(PauseChannelDocument, { input: { channelId: id } }),
                    )
                  }
                  description={page.sendingDescription}
                  test={{
                    state: testing,
                    result:
                      testing === 'delivered'
                        ? text.tested.delivered
                        : testing === 'failed'
                          ? (answered ?? text.tested.failed)
                          : undefined,
                    // The test goes where the channel sends, and nectar answers as that place does.
                    onTest: () => {
                      setTesting('sending');
                      window.setTimeout(() => {
                        const refused = send(TestChannelDocument, {
                          input: {
                            channelId: id,
                            destination: destinationInput(page.type, page.destination),
                          },
                        });
                        setAnswered(refused ? `Failed, ${refused}` : undefined);
                        setTesting(refused ? 'failed' : 'delivered');
                      }, 900);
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
              {page.chart ? (
                <ChartBlock title={text.chart} loading={loading} chart={page.chart} />
              ) : null}
            </Stack>
            <DeliveriesBlock
              kind="channel"
              state={loading ? 'loading' : 'populated'}
              deliveries={page.deliveries}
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
            start={{
              type: page.type,
              name,
              destination: page.destination,
              projects: page.projectIds,
            }}
            projects={toProjectOptions(access)}
            // The API changes a channel's name and destination through one of its projects.
            onSaved={(newName, channel) => {
              const refused =
                send(UpdateChannelDocument, {
                  input: {
                    channelId: id,
                    organizationSlug: organization,
                    projectSlug: page.projectSlug ?? '',
                    name: newName,
                    ...destinationInput(page.type, channel.destination),
                  },
                }) ??
                send(UpdateChannelProjectsDocument, {
                  input: {
                    channelId: id,
                    projectIds: channel.projects.length > 0 ? [...channel.projects] : null,
                  },
                });
              if (refused) {
                return refused;
              }
              setEditing(false);
              toasts.add({ tone: 'success', title: channelsText.form.save.done });
            }}
          />
          <ConfirmDialog
            open={deleting}
            title={`Delete ${name}?`}
            labels={{ cancel: channelsText.form.cancel, confirm: text.delete.submit }}
            onCancel={() => setDeleting(false)}
            onConfirm={() => {
              const refused = send(DeleteNotificationChannelDocument, {
                input: { channelId: id },
              });
              setDeleting(false);
              said(`${name} deleted`, refused);
              if (!refused) {
                onDeleted?.();
              }
            }}
          >
            {`This permanently deletes the channel. ${page.uses} stop reaching it.`}
          </ConfirmDialog>
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Notification channel, on Page / Wide with About this channel and Manage in the
 * aside: one of nectar's channels, the first that is where `state` says. The Sending switch pauses
 * and resumes, Send a test shows what the channel answered, a delivery opens what Hive sent, Edit
 * opens the sheet and Delete asks first, and each is sent to nectar.
 */
export const ChannelScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'failing' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    test: { type: 'radio', options: tests, default: 'idle' },
    deliveryOpen: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ToastProvider labels={toastLabels}>
        <Channel
          key={`${values.state} ${values.dialog} ${values.test} ${values.deliveryOpen} ${viewAs}`}
          {...values}
        />
      </ToastProvider>
    </Session>
  ),
});
