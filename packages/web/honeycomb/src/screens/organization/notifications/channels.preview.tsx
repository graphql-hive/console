import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { ChannelsBlock } from '../../../components/blocks/notifications/channels-block';
import { SlackConnection } from '../../../components/blocks/notifications/slack-connection';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { channelsBlockLabels, channelsText } from '../../../fixtures/notifications';
import {
  channelsHead,
  CreateNotificationChannelDocument,
  DisconnectChannelsSlackDocument,
  newChannelInput,
  NotificationChannelsDocument,
  NotificationsAccessDocument,
  recently,
  toChannelRows,
  toProjectOptions,
} from '../../../fixtures/queries/notifications';
import { channelFormPresets, type ChannelFormPreset } from '../../../fixtures/use-channel-form';
import { FixtureShell, useScreenOrganization, type FixtureLink } from '../../fixture-shell';
import { ChannelSheet } from './notifications-state';

export const nav: NavPath = 'Screens/Organization/Notifications/Channels';

const states = [
  'default',
  'none yet',
  'some projects',
  'loading',
  'couldn’t load',
  'no access',
] as const;
const dialogs = ['none', 'new channel', 'disconnect slack'] as const;
const forms = channelFormPresets.filter(preset => preset !== 'edit');

type Values = {
  state: (typeof states)[number];
  dialog: (typeof dialogs)[number];
  form: ChannelFormPreset;
  slackConnected: boolean;
};

const text = channelsText;
const docsLink = {
  kind: 'external',
  href: text.docs,
  target: '_blank',
  rel: 'noreferrer',
  children: text.docsLabel,
} as const;

export function Channels({
  state,
  dialog,
  form,
  slackConnected,
  rowLink,
}: Values & { rowLink?: (id: string) => FixtureLink }): ReactElement {
  const toasts = useToast();
  const { organization, shell } = useScreenOrganization();
  const access = useAnswer(NotificationsAccessDocument, { organizationSlug: organization });
  const may = access?.organizationBySlug;
  const asked = toChannelRows(
    useAnswer(NotificationChannelsDocument, {
      organizationSlug: organization,
      period: recently(nectar.now).period,
    }),
    nectar.now,
  );
  const [retried, setRetried] = useState(false);
  const [creating, setCreating] = useState(dialog === 'new channel');
  // The form control only places the sheet it opens with.
  const [preset, setPreset] = useState<ChannelFormPreset>(form);
  // Connecting goes through Slack, which nectar has none of, so it is kept here. Disconnecting is sent.
  const [connected, setConnected] = useState(
    slackConnected && state !== 'none yet' && may?.hasSlackIntegration !== false,
  );
  const [disconnecting, setDisconnecting] = useState(dialog === 'disconnect slack');

  const limited = state === 'some projects';
  const noAccess = state === 'no access' || may?.viewerCanCreateNotificationChannels === false;
  const locked = limited || noAccess;
  const failed = state === 'couldn’t load' && !retried;
  const loading = state === 'loading';
  // Someone limited to some projects sees fewer channels: the first three stand in for theirs.
  const rows = limited ? asked.slice(0, 3) : asked;
  const empty = state === 'none yet' || (!noAccess && !loading && !failed && rows.length === 0);
  const start = () => {
    setPreset('empty');
    setCreating(true);
  };
  const slack = text.slack[connected ? 'connected' : 'notConnected'];
  const head = failed ? text.list.failed : { title: channelsHead(rows), lede: text.list.lede };

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Notifications', page: 'Channels' }}
      action={
        locked
          ? {
              label: text.newChannel,
              disabled: true,
              disabledReason: text.cantCreate,
              onClick: () => {},
            }
          : { label: text.newChannel, onClick: start }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            empty ? undefined : (
              <PageHead
                titleKind="statement"
                title={head.title}
                lede={head.lede}
                docsLink={docsLink}
                loading={loading}
              />
            )
          }
        >
          <ChannelsBlock
            state={
              empty
                ? 'empty'
                : loading
                  ? 'loading'
                  : failed
                    ? 'error'
                    : noAccess
                      ? 'no-access'
                      : 'list'
            }
            channels={rows.map(row => ({
              ...row,
              ...rowLink?.(row.id),
            }))}
            docsHref={text.docs}
            onCreate={start}
            onRetry={() => setRetried(true)}
            labels={channelsBlockLabels}
          />
          {/* The Slack tray comes with the data, and only for someone who may change the connection. */}
          {locked || loading || failed || may?.viewerCanModifySlackIntegration === false ? null : (
            <SlackConnection
              connected={connected}
              description={slack.description}
              action={{
                label: slack.action,
                onClick: connected
                  ? () => setDisconnecting(true)
                  : () => {
                      setConnected(true);
                      toasts.add({ tone: 'success', title: text.slack.connectedToast });
                    },
              }}
              labels={{ title: text.slack.title, status: slack.status }}
            />
          )}
          <ChannelSheet
            open={creating && !locked}
            onOpenChange={setCreating}
            preset={preset}
            slackConnected={connected}
            projects={toProjectOptions(access)}
            onSaved={(name, channel) => {
              const refused = send(CreateNotificationChannelDocument, {
                input: newChannelInput(organization, name, channel),
              });
              if (refused) {
                return refused;
              }
              setCreating(false);
              toasts.add({ tone: 'success', title: text.form.create.done });
            }}
          />
          <ConfirmDialog
            open={disconnecting}
            title={text.slack.disconnect.title}
            labels={{ cancel: text.form.cancel, confirm: text.slack.disconnect.submit }}
            onCancel={() => setDisconnecting(false)}
            onConfirm={() => {
              const refused = send(DisconnectChannelsSlackDocument, {
                input: { organizationSlug: organization },
              });
              setDisconnecting(false);
              if (refused) {
                toasts.add({ tone: 'danger', title: refused });
                return;
              }
              setConnected(false);
              toasts.add({ tone: 'success', title: text.slack.disconnect.done });
            }}
          >
            {text.slack.disconnect.body}
          </ConfirmDialog>
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Notification channels, on Page / Wide, with nectar's channels. New channel
 * opens the sheet (`form` places it) and makes the channel in nectar, a row goes to the channel,
 * and the Slack tray connects and disconnects. Someone limited to some projects sees their
 * channels read only, without the Slack tray.
 */
export const ChannelsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    form: { type: 'radio', options: forms, default: 'empty' },
    slackConnected: { type: 'boolean', default: true },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ToastProvider labels={toastLabels}>
        <Channels
          key={`${values.state} ${values.dialog} ${values.form} ${values.slackConnected}`}
          {...values}
        />
      </ToastProvider>
    </Session>
  ),
});
