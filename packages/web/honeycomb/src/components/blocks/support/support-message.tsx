import type { ReactElement, ReactNode } from 'react';
import { Card } from '@graphql-hive/honeycomb-primitives';
import { ReviewComment } from '../../patterns/review-comment/review-comment';

export type SupportMessageProps = {
  /** `hive` is the Hive team's answer, set on a tray so the two sides read apart. */
  from: 'organization' | 'hive';
  /** Who wrote it: a member's name, or "Hive support". */
  author: string;
  /** Overrides the avatar's initials: "H" for the Hive team. */
  initials?: string;
  /** "Today, 09:02". */
  time: ReactNode;
  /** What they said. Line breaks are kept. */
  children: ReactNode;
};

/** Figma's SupportMessage: one message in a ticket's conversation. */
export function SupportMessage({ from, children, ...comment }: SupportMessageProps): ReactElement {
  const message = <ReviewComment {...comment}>{children}</ReviewComment>;
  return from === 'hive' ? <Card variant="tray">{message}</Card> : message;
}
