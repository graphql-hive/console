import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import { graphql } from '../__generated__';
import type { SupportTicketQuery, SupportTicketsQuery } from '../__generated__/graphql';
import type { TicketMessage } from '../../components/blocks/support/ticket-thread';
import { timeWords } from '../labels';
import { support, supportWords, type SupportTicket, type TicketPriority } from '../support';
import { dayLabel, momentOf, timeAgo, timeOf } from './format';

/** Whether the viewer may open and read the organization's support tickets. */
export const SupportAccessDocument = graphql(`
  query SupportAccess($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      viewerCanManageSupportTickets
    }
  }
`);

/** The organization's support tickets. Refused without the Access support tickets permission. */
export const SupportTicketsDocument = graphql(`
  query SupportTickets($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      supportTickets(first: 100) {
        edges {
          node {
            id
            subject
            status
            priority
            updatedAt
            requester {
              id
              displayName
            }
          }
        }
      }
    }
  }
`);

/** One ticket with its conversation. */
export const SupportTicketDocument = graphql(`
  query SupportTicket($organizationSlug: String!, $ticketId: ID!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      supportTicket(id: $ticketId) {
        id
        subject
        status
        priority
        createdAt
        updatedAt
        requester {
          id
          displayName
        }
        comments {
          edges {
            node {
              id
              body
              createdAt
              fromSupport
              author {
                id
                displayName
              }
            }
          }
        }
      }
    }
  }
`);

export const CreateSupportTicketDocument = graphql(`
  mutation CreateSupportTicket($input: SupportTicketCreateInput!) {
    supportTicketCreate(input: $input) {
      ok {
        supportTicketId
      }
      error {
        message
      }
    }
  }
`);

export const ReplyToSupportTicketDocument = graphql(`
  mutation ReplyToSupportTicket($input: SupportTicketReplyInput!) {
    supportTicketReply(input: $input) {
      error {
        message
      }
    }
  }
`);

const priorityOf = (priority: string) => priority.toLowerCase() as TicketPriority;
const statusOf = (status: string) => (status === 'SOLVED' ? 'solved' : 'open');
const firstName = (name: string | undefined) => name?.split(' ')[0] ?? supportWords.member;

/** "12 min ago" today, "Yesterday", then the date. */
const updatedOf = (moment: string, now: Date) => {
  const day = dayLabel(moment, now);
  return day === timeWords.today ? timeAgo(moment, now) : day;
};

/** "Today, 09:02", "12 Nov, 10:20". */
const messageTime = (moment: string, now: Date) =>
  dayLabel(moment, now) === timeWords.today
    ? supportWords.todayAt(timeOf(moment))
    : momentOf(moment, now);

/** The tickets as the Tickets block lists them, newest first as the API answers. */
export const toTickets = (data: SupportTicketsQuery | undefined, now: Date): SupportTicket[] =>
  (data?.organizationBySlug?.supportTickets?.edges ?? []).map(({ node: ticket }) => ({
    id: ticket.id,
    number: supportWords.number(ticket.id),
    subject: ticket.subject,
    openedBy: firstName(ticket.requester?.displayName),
    status: statusOf(ticket.status),
    priority: priorityOf(ticket.priority),
    updated: updatedOf(ticket.updatedAt, now),
    solved: ticket.status === 'SOLVED',
  }));

export type TicketPage = {
  id: string;
  overline: string;
  title: string;
  lede: string;
  messages: TicketMessage[];
  facts: FactEntry[];
  note: string;
};

const noteOf = (priority: TicketPriority) =>
  supportWords.note(support.priorities[priority], support.form.priorityHelp[priority]);

/** One ticket as its page draws it: the head, the conversation oldest first, and About. */
export function toTicketPage(
  data: SupportTicketQuery | undefined,
  now: Date,
): TicketPage | undefined {
  const ticket = data?.organizationBySlug?.supportTicket;
  if (!ticket) {
    return undefined;
  }
  const priority = priorityOf(ticket.priority);
  const status = statusOf(ticket.status);
  const opener = firstName(ticket.requester?.displayName);
  // The API answers the newest comment first, and the page reads down from the first.
  const replies = [...(ticket.comments?.edges ?? [])]
    .map(edge => edge.node)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const last = replies.at(-1);
  const member = (id: string, name: string, moment: string, body: string): TicketMessage => ({
    id,
    from: 'organization',
    author: name,
    initials: name.slice(0, 2).toUpperCase(),
    time: messageTime(moment, now),
    body,
  });
  return {
    id: ticket.id,
    overline: supportWords.overline(ticket.id, support.priorities[priority]),
    title: ticket.subject,
    lede:
      status === 'solved'
        ? supportWords.solved(dayLabel(ticket.updatedAt, now))
        : last?.fromSupport
          ? supportWords.replied(timeAgo(last.createdAt, now))
          : supportWords.waiting(timeAgo(ticket.updatedAt, now)),
    // The first comment is the ticket's own description.
    messages: replies.map(reply =>
      reply.fromSupport
        ? {
            id: reply.id,
            from: 'hive' as const,
            author: supportWords.hive.author,
            initials: supportWords.hive.initials,
            time: messageTime(reply.createdAt, now),
            body: reply.body,
          }
        : member(reply.id, firstName(reply.author?.displayName), reply.createdAt, reply.body),
    ),
    facts: [
      {
        label: supportWords.facts.status,
        kind: 'status',
        tone: status === 'open' ? 'info' : 'success',
        value: support.statuses[status],
      },
      { label: supportWords.facts.priority, value: support.priorities[priority] },
      { label: supportWords.facts.id, value: supportWords.number(ticket.id) },
      { label: supportWords.facts.openedBy, value: opener },
      { label: supportWords.facts.opened, value: messageTime(ticket.createdAt, now) },
      { label: supportWords.facts.updated, value: updatedOf(ticket.updatedAt, now) },
    ],
    note: noteOf(priority),
  };
}
