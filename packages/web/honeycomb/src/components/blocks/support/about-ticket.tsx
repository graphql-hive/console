import type { ReactElement } from 'react';
import { FactsBlock, type FactsBlockProps } from '../facts-block/facts-block';

export type AboutTicketProps = FactsBlockProps;

/** Figma's About ticket: the facts of one ticket, in a tray beside its conversation. */
export function AboutTicket(props: AboutTicketProps): ReactElement {
  return <FactsBlock {...props} />;
}
