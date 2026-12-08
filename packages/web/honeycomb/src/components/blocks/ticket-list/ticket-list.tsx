import type { ReactElement, ReactNode } from 'react';
import type { RowLink } from '../../primitives/link/row-link';
import { RowTitle } from '../../primitives/link/row-title';
import { listStyles } from '../../../styles/list.css';
import { ticketListStyles } from './ticket-list.css';

/** With `href`, the whole row is the link's click target. */
export type TicketEntry = RowLink & {
  /** The ticket's subject. */
  title: string;
  /** Who it waits on and when it last moved: "Waiting on you · updated 2 h ago". */
  meta?: ReactNode;
};

export type TicketListProps = {
  /** The open support tickets, latest first. */
  items: readonly TicketEntry[];
};

function TicketListItem({ title, meta, href, render }: TicketEntry): ReactElement {
  return (
    <li className={ticketListStyles.row}>
      <RowTitle variant="bodyDense" href={href} render={render}>
        {title}
      </RowTitle>
      {meta ? <span className={ticketListStyles.meta}>{meta}</span> : null}
    </li>
  );
}

/** The open support tickets: each by subject, with who it waits on. */
export function TicketList({ items }: TicketListProps): ReactElement {
  return (
    <ul className={`${listStyles.list} ${listStyles.spaced}`}>
      {items.map((item, index) => (
        <TicketListItem key={index} {...item} />
      ))}
    </ul>
  );
}
