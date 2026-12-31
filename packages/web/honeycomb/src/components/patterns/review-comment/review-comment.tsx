import type { ReactElement, ReactNode } from 'react';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { Avatar } from '../avatar/avatar';
import { reviewCommentStyles } from './review-comment.css';

export type ReviewCommentProps = {
  /** Who wrote it. Their avatar's initials come from this. */
  author: string;
  /** Overrides the avatar's initials, for a team that goes by one letter. */
  initials?: string;
  /** When, as the page words it: "2 hr ago". */
  time: ReactNode;
  /** What they said. Line breaks are kept. */
  children: ReactNode;
};

/** One comment in a thread: who, when and what they said. */
export function ReviewComment({
  author,
  initials,
  time,
  children,
}: ReviewCommentProps): ReactElement {
  return (
    <Row gap={2.5} align="start">
      <Avatar name={author} initials={initials} size="sm" />
      <div className={reviewCommentStyles.text}>
        <div className={reviewCommentStyles.meta}>
          <span className={reviewCommentStyles.author}>{author}</span>
          <span className={reviewCommentStyles.time}>{time}</span>
        </div>
        <p className={reviewCommentStyles.body}>{children}</p>
      </div>
    </Row>
  );
}
