import type { SchemaNotificationRow } from '../components/blocks/notifications/schema-notifications';

export type NotifiedChannel = Omit<SchemaNotificationRow, 'href' | 'render'> & {
  /** What the Choose channels form says after the name. */
  note: string;
  failing?: boolean;
};

/** Every channel the project can use, in the order the form lists them. */
export const usableChannels: readonly NotifiedChannel[] = [
  {
    id: 'prod-alerts',
    status: { tone: 'success', label: 'Healthy' },
    name: '#prod-alerts',
    type: 'Slack',
    sendsTo: '#prod-alerts',
    lastDelivered: '2 hr ago',
    note: 'Slack',
  },
  {
    id: 'on-call',
    status: { tone: 'danger', label: 'Failing for 26 hr' },
    name: 'On-call',
    type: 'Webhook',
    sendsTo: 'hooks.acme.dev',
    lastDelivered: '27 hr ago',
    note: 'Webhook, failing since 16 Nov',
    failing: true,
  },
  {
    id: 'mobile',
    status: { tone: 'success', label: 'Healthy' },
    name: 'Mobile team',
    type: 'Discord',
    sendsTo: 'discord.com',
    lastDelivered: '2 days ago',
    note: 'Discord',
  },
];

export const chosenChannels = ['prod-alerts', 'on-call'];

export const channelTypeNames: Record<string, string> = {
  SLACK: 'Slack',
  WEBHOOK: 'Webhook',
  DISCORD: 'Discord',
  MSTEAMS_WEBHOOK: 'MS Teams',
};

export type ChannelStanding = 'healthy' | 'failing' | 'paused' | 'off' | 'none';

/** A channel's status in the table. `hours` is how long a failing one has been failing. */
export const channelStatus = (
  standing: ChannelStanding,
  hours?: number,
): NotifiedChannel['status'] =>
  standing === 'failing'
    ? { tone: 'danger', label: hours ? `Failing for ${hours} hr` : 'Failing' }
    : standing === 'healthy'
      ? { tone: 'success', label: 'Healthy' }
      : {
          tone: 'neutral',
          label: standing === 'paused' ? 'Paused' : standing === 'off' ? 'Off' : 'No recent calls',
        };

/** What the Choose channels form says after a channel's name. `since` is a day: "16 Nov". */
export const channelNote = (type: string, standing: ChannelStanding, since?: string) =>
  standing === 'failing'
    ? `${type}, failing${since ? ` since ${since}` : ''}`
    : standing === 'paused' || standing === 'off'
      ? `${type}, ${standing}`
      : type;

const numbers = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const spelled = (n: number) => numbers[n] ?? String(n);

export const schemaNotifications = {
  // Figma draws two headlines: none chosen, and two with one failing. The rest follow their shape.
  headline: (chosen: number, failing: number) =>
    chosen === 0
      ? 'No channel hears about schema changes.'
      : [
          `${spelled(chosen)} ${chosen === 1 ? 'channel hears' : 'channels hear'} about schema changes.`,
          failing === 0
            ? ''
            : chosen === 1
              ? 'It is failing.'
              : `${spelled(failing)} ${failing === 1 ? 'is' : 'are'} failing.`,
        ]
          .filter(Boolean)
          .join(' '),
  lede: (chosen: number) =>
    chosen === 0
      ? 'Choose channels to send a message when a publish to production changes the schema or has errors.'
      : 'Sent when a publish to production changes the schema or has errors.',
  docs: {
    children: 'How schema notifications work',
    href: 'https://example.com/docs/schema-notifications',
  },
  choose: 'Choose channels',
  // Figma draws the action off for a viewer, without saying why.
  cantChoose: 'Choosing channels needs permission to modify this target’s settings.',
  table: {
    title: 'Schema notifications',
    columns: {
      status: 'Status',
      name: 'Channel',
      type: 'Type',
      sendsTo: 'Sends to',
      lastDelivered: 'Last delivered',
    },
    empty: 'No channel hears about schema changes on production.',
    // Figma draws no failed load.
    error: 'The channels couldn’t be loaded. Nothing was changed.',
    retry: 'Retry',
  },
  form: {
    title: 'Schema notifications',
    description: 'Sent when a publish to production changes the schema or has errors.',
    empty:
      'This project can’t use any channel yet. Create one, or change which projects an existing channel serves.',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
  },
  channelsLink: 'Notification channels',
  // Figma draws no confirmation and no failed save.
  done: 'Schema notifications saved',
  failedSave: 'The channels couldn’t be saved. Try again.',
};
