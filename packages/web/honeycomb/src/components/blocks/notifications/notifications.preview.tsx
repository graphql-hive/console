import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  channelFacts,
  channelManageLabels,
  channelPages,
  channelRows,
  channelsBlockLabels,
  channelsText,
  deliveriesBlockLabels,
  emailDeliveries,
  emailsText,
  failingDeliveries,
} from '../../../fixtures/notifications';
import { FactsBlock } from '../facts-block/facts-block';
import { ChannelManage } from './channel-manage';
import { ChannelsBlock } from './channels-block';
import { DeliveriesBlock } from './deliveries-block';
import { SlackConnection } from './slack-connection';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Notifications';

const noop = () => {};
const channelStates = ['list', 'empty', 'loading', 'error', 'no-access'] as const;

/** Figma's Channels block: a row goes to the channel. */
export const Channels = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: channelStates, default: 'list' },
  }),
  render: ({ state }) => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <ChannelsBlock
          state={state}
          channels={channelRows}
          docsHref={channelsText.docs}
          onCreate={noop}
          onRetry={noop}
          labels={channelsBlockLabels}
        />
      </div>
    </div>
  ),
});

const kinds = ['channel', 'email'] as const;
const logStates = ['populated', 'loading', 'none', 'unavailable'] as const;
const column = { width: '52.9375rem' } as const;

function HeldDeliveries({
  kind,
  state,
}: {
  kind: (typeof kinds)[number];
  state: (typeof logStates)[number];
}): ReactElement {
  const [openId, setOpenId] = useState<string | undefined>();
  const email = kind === 'email';
  const rows = email ? emailDeliveries : failingDeliveries;
  return (
    <DeliveriesBlock
      kind={kind}
      state={state === 'loading' ? 'loading' : 'populated'}
      deliveries={state === 'populated' ? rows : []}
      empty={
        state === 'unavailable'
          ? { message: emailsText.unavailableLog }
          : email
            ? emailsText.none
            : { message: channelsText.channel.none }
      }
      openId={openId}
      onOpenChange={setOpenId}
      showing={email ? emailsText.showing(7, 46) : undefined}
      onLoadMore={email ? noop : undefined}
      labels={deliveriesBlockLabels(kind)}
    />
  );
}

/**
 * Figma's Deliveries and Emails blocks, one component. A row opens DeliveryDetails. `channel` is
 * at the width it has beside the channel's trays.
 */
export const Deliveries = createPreview({
  controls: defineControls({
    kind: { type: 'radio', options: kinds, default: 'channel' },
    state: { type: 'radio', options: logStates, default: 'populated' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div
        className={values.kind === 'email' ? blockPreviewStyles.width.full : undefined}
        style={values.kind === 'email' ? undefined : column}
      >
        <HeldDeliveries key={`${values.kind} ${values.state}`} {...values} />
      </div>
    </div>
  ),
});

const manageStates = ['on', 'paused', 'off by Hive'] as const;
const tests = ['idle', 'sending', 'delivered', 'failed'] as const;
const aside = {
  display: 'flex',
  flexDirection: 'column',
  gap: '1rem',
  width: '18.8125rem',
} as const;

function HeldManage({
  sending,
  test,
}: {
  sending: (typeof manageStates)[number];
  test: (typeof tests)[number];
}): ReactElement {
  const page = channelPages[sending === 'on' ? 'failing' : sending === 'paused' ? 'paused' : 'off'];
  const [on, setOn] = useState(page.sending);
  return (
    <div style={aside}>
      <FactsBlock
        facts={channelFacts(page.status, false)}
        labels={{ title: channelsText.channel.about }}
      />
      <ChannelManage
        sending={on}
        onSendingChange={setOn}
        description={on ? channelPages.failing.sendingDescription : page.sendingDescription}
        test={{
          state: test,
          result:
            test === 'delivered'
              ? channelsText.channel.tested.delivered
              : test === 'failed'
                ? channelsText.channel.tested.failed
                : undefined,
          onTest: noop,
        }}
        onDelete={noop}
        labels={channelManageLabels}
      />
    </div>
  );
}

/** Figma's About this channel and ChannelManage trays, at the width of the Wide page's aside. */
export const Manage = createPreview({
  controls: defineControls({
    sending: { type: 'radio', options: manageStates, default: 'on' },
    test: { type: 'radio', options: tests, default: 'idle' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <HeldManage key={`${values.sending} ${values.test}`} {...values} />
    </div>
  ),
});

/** Figma's SlackConnection, in its Slack tray. */
export const Slack = createPreview({
  controls: defineControls({
    connected: { type: 'boolean', default: true },
  }),
  render: ({ connected }) => {
    const text = channelsText.slack[connected ? 'connected' : 'notConnected'];
    return (
      <div className={blockPreviewStyles.page}>
        <div className={blockPreviewStyles.width.full}>
          <SlackConnection
            connected={connected}
            description={text.description}
            action={{ label: text.action, onClick: noop }}
            labels={{ title: channelsText.slack.title, status: text.status }}
          />
        </div>
      </div>
    );
  },
});
