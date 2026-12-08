import { useId, type ReactElement, type ReactNode } from 'react';
import { Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { marginNoteStyles } from './margin-note.css';

export type MarginNoteProps = {
  /** `accent` explains something, such as What's a project?; `neutral` holds data, such as Recently. */
  tone?: 'accent' | 'neutral';
  title: string;
  /** A link under the body, external by default. */
  link?: LinkProps;
  /** A sentence or two, or rows, an endpoint box or a list. */
  children: ReactNode;
};

/** A note in the notes column of `PageArticle`. */
export function MarginNote({
  tone = 'accent',
  title,
  link,
  children,
}: MarginNoteProps): ReactElement {
  const id = useId();
  return (
    <aside className={marginNoteStyles.note[tone]} aria-labelledby={id}>
      <h2 id={id} className={marginNoteStyles.title}>
        {title}
      </h2>
      <div className={marginNoteStyles.body}>{children}</div>
      {link ? <Link kind="external" {...link} /> : null}
    </aside>
  );
}
