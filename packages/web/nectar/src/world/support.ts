import { length } from './time';
import type { Duration, Ticket } from './types';
import type { OrganizationNode } from './world';

export type CommentNode = {
  id: string;
  ago: Duration;
  body: string;
  fromSupport: boolean;
  /** A `Person.key`. Left out for support. */
  by?: string;
};

export type TicketNode = {
  /** The help desk's number for the ticket, as a text. */
  id: string;
  organization: OrganizationNode;
  data: Ticket;
  /** Newest first. The oldest is the ticket's description. */
  comments: CommentNode[];
};

const held = new WeakMap<OrganizationNode, TicketNode[]>();

export const ticketNode = (organization: OrganizationNode, data: Ticket): TicketNode => ({
  id: String(data.number),
  organization,
  data,
  comments: [
    ...(data.replies ?? []).map((reply, index) => ({
      id: `${data.number}${String(index + 2).padStart(2, '0')}`,
      ago: reply.ago,
      body: reply.body,
      fromSupport: reply.fromSupport === true,
      by: reply.fromSupport ? undefined : (reply.by ?? data.by),
    })),
    {
      id: `${data.number}01`,
      ago: data.opened,
      body: data.description,
      fromSupport: false,
      by: data.by,
    },
  ].sort((a, b) => length(a.ago) - length(b.ago)),
});

/** When something was last said in a ticket. */
export const updatedOf = (ticket: TicketNode): Duration => ticket.comments[0]?.ago ?? {};

/** An organization's support tickets, the one last written in first. */
export function ticketsOf(organization: OrganizationNode): TicketNode[] {
  let tickets = held.get(organization);
  if (!tickets) {
    tickets = (organization.data.tickets ?? []).map(data => ticketNode(organization, data));
    held.set(organization, tickets);
  }
  return tickets.sort((a, b) => length(updatedOf(a)) - length(updatedOf(b)));
}
