import type { Resolvers } from '../__generated__/types';
import { allowed } from '../answer/can';
import { connection } from '../answer/connection';
import { ticketNode, ticketsOf, updatedOf } from '../world/support';
import { ago } from '../world/time';

// The help desk's wording for a text that is too short.
const tooShort = (least: number) =>
  `Too small: expected string to have >=${least} character${least === 1 ? '' : 's'}`;

export const supportResolvers: Resolvers = {
  Organization: {
    supportTickets: (organization, _page, { world }) => {
      allowed(world, organization, 'support:manageTickets');
      // The API answers the first hundred, whatever page is asked for.
      return connection(ticketsOf(organization), { first: 100 });
    },
    supportTicket: (organization, { id }, { world }) => {
      allowed(world, organization, 'support:manageTickets');
      return ticketsOf(organization).find(ticket => ticket.id === id) ?? null;
    },
  },
  SupportTicket: {
    subject: ticket => ticket.data.subject,
    description: ticket => ticket.data.description,
    priority: ticket => ticket.data.priority,
    status: ticket => (ticket.data.solved ? 'SOLVED' : 'OPEN'),
    createdAt: (ticket, _args, { now }) => ago(now, ticket.data.opened),
    updatedAt: (ticket, _args, { now }) => ago(now, updatedOf(ticket)),
    comments: ticket => connection(ticket.comments),
  },
  SupportTicketComment: {
    createdAt: (comment, _args, { now }) => ago(now, comment.ago),
  },
  Mutation: {
    supportTicketCreate: (_, { input }, { world }) => {
      const subject = input.subject;
      const description = input.description;
      if (subject.length < 3 || description.length < 3) {
        return { ok: null, error: { message: tooShort(3) } };
      }
      const organization = world.organization({ slug: input.organizationSlug });
      if (!organization) {
        throw new Error('Organization not found');
      }
      allowed(world, organization, 'support:manageTickets');
      const tickets = ticketsOf(organization);
      const number = Math.max(4000, ...tickets.map(ticket => ticket.data.number)) + 1;
      const ticket = ticketNode(organization, {
        number,
        subject,
        description,
        priority: input.priority,
        opened: {},
        by: world.viewer.key,
      });
      tickets.unshift(ticket);
      return { ok: { supportTicketId: ticket.id }, error: null };
    },
    supportTicketReply: (_, { input }, { world }) => {
      if (input.body.length < 1) {
        return { ok: null, error: { message: tooShort(1) } };
      }
      const organization = world.organization({ slug: input.organizationSlug });
      if (!organization) {
        throw new Error('Organization not found');
      }
      allowed(world, organization, 'support:manageTickets');
      const ticket = ticketsOf(organization).find(one => one.id === input.ticketId);
      if (!ticket) {
        return { ok: null, error: { message: 'Ticket not found' } };
      }
      ticket.comments.unshift({
        id: `${ticket.id}${String(ticket.comments.length + 1).padStart(2, '0')}`,
        ago: {},
        body: input.body,
        fromSupport: false,
        by: world.viewer.key,
      });
      return { ok: { supportTicketId: ticket.id }, error: null };
    },
  },
};
