import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { ChannelsBlock } from '../../../components/blocks/notifications/channels-block';
import { SlackConnection } from '../../../components/blocks/notifications/slack-connection';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import {
  channelRows,
  channelRowsForSomeProjects,
  channelsBlockLabels,
  channelsText,
} from '../../../fixtures/notifications';
import { channelFormPresets, type ChannelFormPreset } from '../../../fixtures/use-channel-form';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';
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
  const [retried, setRetried] = useState(false);
  const [creating, setCreating] = useState(dialog === 'new channel');
  // The form control only places the sheet it opens with.
  const [preset, setPreset] = useState<ChannelFormPreset>(form);
  const [connected, setConnected] = useState(slackConnected && state !== 'none yet');
  const [disconnecting, setDisconnecting] = useState(dialog === 'disconnect slack');

  const limited = state === 'some projects';
  const locked = limited || state === 'no access';
  const failed = state === 'couldn’t load' && !retried;
  const loading = state === 'loading';
  const empty = state === 'none yet';
  const start = () => {
    setPreset('empty');
    setCreating(true);
  };
  const slack = text.slack[connected ? 'connected' : 'notConnected'];
  const head = failed ? text.list.failed : limited ? text.list.some : text.list;

  return (
    <FixtureShell
      scope="organization"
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
                    : state === 'no access'
                      ? 'no-access'
                      : 'list'
            }
            channels={(limited ? channelRowsForSomeProjects : channelRows).map(row => ({
              ...row,
              ...rowLink?.(row.id),
            }))}
            docsHref={text.docs}
            onCreate={start}
            onRetry={() => setRetried(true)}
            labels={channelsBlockLabels}
          />
          {/* The Slack tray comes with the data, and only for someone who may change the connection. */}
          {locked || loading || failed ? null : (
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
            onSaved={() => {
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
              setDisconnecting(false);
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
 * Figma's Screen / Notification channels, on Page / Wide. New channel opens the sheet (`form`
 * places it), a row goes to the channel, and the Slack tray connects and disconnects. Someone
 * limited to some projects sees their channels read only, without the Slack tray.
 */
export const ChannelsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    form: { type: 'radio', options: forms, default: 'empty' },
    slackConnected: { type: 'boolean', default: true },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Channels
        key={`${values.state} ${values.dialog} ${values.form} ${values.slackConnected}`}
        {...values}
      />
    </ToastProvider>
  ),
});
