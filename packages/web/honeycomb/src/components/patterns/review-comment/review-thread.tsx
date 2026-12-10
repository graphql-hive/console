import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { Button, CodeLabel, Tag, Textarea } from '@graphql-hive/honeycomb-primitives';
import { ReviewComment, type ReviewCommentProps } from './review-comment';
import { reviewThreadStyles as styles } from './review-thread.css';

export type ReviewThreadComment = Omit<ReviewCommentProps, 'children'> & {
  id: string;
  body: ReactNode;
};

export type ReviewThreadProps = {
  /** The schema coordinate the thread is on: "User.pronouns". */
  coordinate: string;
  /** Where the coordinate is, after it: "in users". */
  place?: ReactNode;
  /** Oldest first. None for a thread that is being started. */
  comments: readonly ReviewThreadComment[];
  /**
   * A resolved thread, folded to one line: what it holds, and the button that opens it. The
   * comments don't show while this is given.
   */
  resolved?: { summary: ReactNode; show: { label: string; onClick: () => void } };
  /** The line has changed since the comments were written: a tag, and the line as it was. */
  outdated?: { tag: string; line: string };
  /**
   * The box that adds to the thread. Leave it out for someone who can't comment. With `onCancel`
   * it starts a thread; with `onResolve` it replies to one.
   */
  composer?: {
    value: string;
    onValueChange: (value: string) => void;
    /** Names the box, and stands in it while it is empty: "Reply". */
    label: string;
    /** "Reply", or "Comment" for a new thread. Off while the box is empty. */
    submit: { label: string; onClick: () => void };
    cancel?: { label: string; onClick: () => void };
    resolve?: { label: string; onClick: () => void };
    busy?: boolean;
  };
};

function ThreadComment({ comment }: { comment: ReviewThreadComment }): ReactElement {
  const { id: _id, body, ...who } = comment;
  return <ReviewComment {...who}>{body}</ReviewComment>;
}

/**
 * Figma's ReviewThread: the comments on one schema coordinate, with a box to reply. A new thread
 * is only the box, a resolved one folds to a line, and one whose line has changed shows the line
 * as it was reviewed.
 */
export function ReviewThread({
  coordinate,
  place,
  comments,
  resolved,
  outdated,
  composer,
}: ReviewThreadProps): ReactElement {
  const starting = composer?.cancel !== undefined;
  const empty = !composer || composer.value.trim() === '';
  const root = useRef<HTMLDivElement>(null);
  // A new thread opens from a line the person selected, so the box takes the focus.
  useEffect(() => {
    if (starting) {
      root.current?.querySelector('textarea')?.focus();
    }
  }, [starting]);
  return (
    <div ref={root} className={styles.thread}>
      <div className={styles.head}>
        <CodeLabel>{coordinate}</CodeLabel>
        {place && !resolved ? <span className={styles.quiet}>{place}</span> : null}
        <span className={styles.spacer} />
        {resolved ? <span className={styles.quiet}>{resolved.summary}</span> : null}
        {resolved ? (
          <Button variant="ghost" size="sm" onClick={resolved.show.onClick}>
            {resolved.show.label}
          </Button>
        ) : null}
        {outdated && !resolved ? <Tag>{outdated.tag}</Tag> : null}
      </div>
      {resolved ? null : (
        <>
          {outdated ? <code className={styles.line}>{outdated.line}</code> : null}
          {comments.map(comment => (
            <ThreadComment key={comment.id} comment={comment} />
          ))}
          {composer ? (
            <>
              <Textarea
                aria-label={composer.label}
                placeholder={composer.label}
                value={composer.value}
                readOnly={composer.busy}
                onChange={event => composer.onValueChange(event.currentTarget.value)}
              />
              <div className={styles.actions}>
                {composer.cancel ? (
                  <Button variant="ghost" size="sm" onClick={composer.cancel.onClick}>
                    {composer.cancel.label}
                  </Button>
                ) : null}
                {composer.resolve ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={composer.busy}
                    onClick={composer.resolve.onClick}
                  >
                    {composer.resolve.label}
                  </Button>
                ) : null}
                <Button
                  variant={starting ? 'primary' : 'secondary'}
                  size="sm"
                  disabled={empty || composer.busy}
                  onClick={composer.submit.onClick}
                >
                  {composer.submit.label}
                </Button>
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
