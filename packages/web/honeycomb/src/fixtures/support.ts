import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { TicketMessage, TicketThreadLabels } from '../components/blocks/support/ticket-thread';
import type { TicketRow, TicketsBlockLabels } from '../components/blocks/support/tickets-block';
import { timeWords } from './labels';
import { settingsOrganization as org } from './settings';

/** What a ticket's row and its page say around the ticket's own text. */
export const supportWords = {
  member: 'A member',
  hive: { author: 'Hive support', initials: 'H' },
  number: (id: string) => `#${id}`,
  todayAt: (time: string) => `Today, ${time}`,
  solved: (day: string) =>
    day === timeWords.today || day === timeWords.yesterday
      ? `Solved ${day.toLowerCase()}.`
      : `Solved on ${day}.`,
  replied: (ago: string) => `Open. Hive support replied ${ago}.`,
  waiting: (ago: string) => `Open. Waiting for Hive support since ${ago}.`,
  overline: (id: string, priority: string) => `Ticket #${id} · ${priority}`,
  facts: {
    status: 'Status',
    priority: 'Priority',
    id: 'Ticket ID',
    openedBy: 'Opened by',
    opened: 'Opened',
    updated: 'Last updated',
  },
  note: (priority: string, help: string) =>
    `${priority} is for ${help.charAt(0).toLowerCase()}${help.slice(1)}`,
};

export type TicketPriority = 'normal' | 'high' | 'urgent';

const priorities = { normal: 'Normal', high: 'High', urgent: 'Urgent' } as const;
const statuses = { open: 'Open', solved: 'Solved' } as const;
const hive = 'Hive support';

/** The wording of the Support pages and the New ticket sheet. */
export const support = {
  overline: 'Organization',
  title: 'Support',
  lede: 'Tickets your organization has opened with the Hive team. Everyone here who can access support tickets sees all of them.',
  newTicket: 'New ticket',
  noPermission: 'You need the Access support tickets permission to open a ticket.',
  showing: 'Showing 20 of 147',
  sent: 'Ticket sent',
  priorities,
  statuses,
  filter: {
    status: 'Status',
    priority: 'Priority',
    anyStatus: 'All statuses',
    anyPriority: 'All priorities',
  },
  form: {
    title: 'New ticket',
    description: 'Tell the Hive team what’s wrong or unclear. They answer in the ticket.',
    priority: 'Priority',
    priorityHelp: {
      normal: 'Minor problems or general questions with little to no impact on functionality.',
      high: 'Problems that significantly hinder functionality while the platform stays operational.',
      urgent: 'Problems that halt essential functionality, with no workaround available.',
    },
    subject: 'Subject',
    subjectPlaceholder: 'One line that says what’s wrong',
    subjectError: 'Subject must be at least 2 characters.',
    body: 'Description',
    bodyPlaceholder:
      'What happened, where, and since when. Add a target, an operation or an error ID if you have one.',
    bodyError: 'Description must be at least 5 characters.',
    where: 'Where you were',
    whereValue: `/${org}/storefront-api/production/checks · Error ID 8f2c41ab`,
    whereHelp: 'Sent with the ticket. Clear it to leave it out.',
    failed: 'Couldn’t send your ticket. Nothing was sent. Try again in a moment.',
    filled: {
      subject: 'Usage reports rejected with 429 since this morning',
      body: 'Since about 08:40 UTC our gateways get 429 from the usage endpoint for storefront-api / production. Nothing changed on our side overnight.',
    },
    labels: { cancel: 'Cancel', submit: 'Send ticket', sending: 'Sending…' },
  },
  ticket: {
    back: 'Support',
    reply: 'Confirmed, reports are going through again since 09:50. Thanks for the quick fix.',
    you: 'Sam Rivera',
    now: 'Just now',
    notFound: {
      title: 'This ticket isn’t here.',
      lede: 'Ticket #4999 doesn’t exist, or it belongs to another organization.',
    },
    about: 'About this ticket',
  },
} as const;

export const ticketsBlockLabels: TicketsBlockLabels = {
  title: 'Tickets',
  columns: {
    number: 'ID',
    subject: 'Subject',
    openedBy: 'Opened by',
    status: 'Status',
    priority: 'Priority',
    updated: 'Last updated',
  },
  empty: {
    title: 'No tickets yet',
    body: 'Open a ticket to reach the Hive support team. Tickets opened by anyone in this organization are listed here.',
    action: 'New ticket',
  },
  error: 'Couldn’t load support tickets. Nothing was sent or changed.',
  retry: 'Try again',
  noAccess:
    'You need the Access support tickets permission to see this organization’s tickets or open one. An organization admin can add it to your role.',
  unavailable:
    'Ticket support isn’t switched on for this Hive install. Ask whoever runs it how to get help.',
  loadMore: 'Load more',
};

export const ticketThreadLabels: TicketThreadLabels = {
  title: 'Conversation',
  reply: 'Reply',
  placeholder: 'Write a reply',
  send: 'Send reply',
  sending: 'Sending…',
  error: 'Couldn’t send your reply. It’s still in the box below.',
  retry: 'Try again',
};

export type SupportTicket = Omit<TicketRow, 'status' | 'priority' | 'href'> & {
  status: keyof typeof statuses;
  priority: TicketPriority;
};

const ticket = (
  number: string,
  subject: string,
  openedBy: string,
  status: keyof typeof statuses,
  priority: TicketPriority,
  updated: string,
): SupportTicket => ({
  id: number,
  number: `#${number}`,
  subject,
  openedBy,
  status,
  priority,
  updated,
  solved: status === 'solved',
});

export const supportTickets: readonly SupportTicket[] = [
  ticket(
    '4821',
    'Usage reports rejected with 429 since this morning',
    'Nadia',
    'open',
    'urgent',
    '12 min ago',
  ),
  ticket(
    '4807',
    'Check passes locally but fails in CI with the same SDL',
    'Marco',
    'open',
    'high',
    '3 hr ago',
  ),
  ticket(
    '4790',
    'Can we raise the operations limit before the sale?',
    'Priya',
    'open',
    'normal',
    'Yesterday',
  ),
  ticket(
    '4712',
    'SSO: new members get the wrong default role',
    'Tomas',
    'solved',
    'high',
    '12 Nov',
  ),
  ticket('4655', 'Invoice shows the wrong billing address', 'Priya', 'solved', 'normal', '28 Oct'),
  ticket(
    '4601',
    'How do contracts treat @tag on interfaces?',
    'Marco',
    'solved',
    'normal',
    '9 Oct',
  ),
];

export const ticketRow = (entry: SupportTicket): TicketRow => ({
  ...entry,
  status: {
    tone: entry.status === 'open' ? 'info' : 'success',
    label: statuses[entry.status],
  },
  priority: {
    label: priorities[entry.priority],
    tone:
      entry.priority === 'urgent' ? 'danger' : entry.priority === 'high' ? 'primary' : undefined,
  },
  href: '#',
});

const fromHive = (id: string, time: string, body: string): TicketMessage => ({
  id,
  from: 'hive',
  author: hive,
  initials: 'H',
  time,
  body,
});

const fromMember = (id: string, author: string, time: string, body: string): TicketMessage => ({
  id,
  from: 'organization',
  author,
  initials: author.slice(0, 2).toUpperCase(),
  time,
  body,
});

type TicketPage = {
  overline: string;
  title: string;
  lede: string;
  messages: readonly TicketMessage[];
  facts: readonly FactEntry[];
  note: string;
};

const facts = (
  status: keyof typeof statuses,
  priority: TicketPriority,
  number: string,
  openedBy: string,
  opened: string,
  updated: string,
): FactEntry[] => [
  {
    label: 'Status',
    kind: 'status',
    tone: status === 'open' ? 'info' : 'success',
    value: statuses[status],
  },
  { label: 'Priority', value: priorities[priority] },
  { label: 'Ticket ID', value: number },
  { label: 'Opened by', value: openedBy },
  { label: 'Opened', value: opened },
  { label: 'Last updated', value: updated },
];

export const openTicket: TicketPage = {
  overline: 'Ticket #4821 · Urgent',
  title: 'Usage reports rejected with 429 since this morning',
  lede: 'Open. Hive support replied 12 minutes ago.',
  messages: [
    fromMember(
      '1',
      'Nadia',
      'Today, 09:02',
      'Since about 08:40 UTC our gateways get 429 from the usage endpoint for storefront-api / production. Nothing changed on our side overnight. Schema checks and publishes still work.',
    ),
    fromHive(
      '2',
      'Today, 09:15',
      'Thanks for the report. We can see the rejected requests on our side, and your organization is under its monthly limit, so this isn’t the usage pause. We’re looking into it now.',
    ),
    fromHive(
      '3',
      'Today, 09:48',
      'We found the cause and rolled back a change from 08:38 UTC. Reports should be accepted again. Can you confirm from your side?',
    ),
  ],
  facts: facts('open', 'urgent', '#4821', 'Nadia', 'Today, 09:02', '12 min ago'),
  note: 'Urgent is for problems that halt essential functionality, with no workaround available.',
};

export const solvedTicket: TicketPage = {
  overline: 'Ticket #4712 · High',
  title: 'SSO: new members get the wrong default role',
  lede: 'Solved on 12 Nov.',
  messages: [
    fromMember(
      '1',
      'Tomas',
      '12 Nov, 10:20',
      'People who sign in through our identity provider for the first time get Viewer, but we set the default role to Schema reviewer last week.',
    ),
    fromHive(
      '2',
      '12 Nov, 11:05',
      'Thanks. We found the problem and deployed a fix an hour ago. New members now get the default role you set.',
    ),
    fromMember(
      '3',
      'Tomas',
      '12 Nov, 14:40',
      'Confirmed, the last two sign-ins got the right role. Thanks.',
    ),
    fromHive('4', '12 Nov, 14:52', 'Great. Marking this as solved.'),
  ],
  facts: facts('solved', 'high', '#4712', 'Tomas', '12 Nov, 10:20', '12 Nov, 14:52'),
  note: 'High is for problems that significantly hinder functionality while the platform stays operational.',
};
