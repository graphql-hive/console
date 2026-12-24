import type { ReactElement, ReactNode } from 'react';
import { ActionLink, Card, type LinkAction } from '@graphql-hive/honeycomb-primitives';
import { entryStyles } from './entry.css';

/** The card every block on a signed-out page shares. Not exported from the package. */
export function EntryCard({
  layout = 'start',
  children,
}: {
  layout?: 'start' | 'centered';
  children: ReactNode;
}): ReactElement {
  return (
    <Card>
      <div className={entryStyles.body[layout]}>{children}</div>
    </Card>
  );
}

/** A sentence and the link to the other page: "Don't have an account? Sign up". */
export type EntryFooter = { text?: ReactNode; link: LinkAction };

export function EntryFooterRow({ text, link }: EntryFooter): ReactElement {
  return (
    <p className={entryStyles.footer}>
      {text ? <span>{text}</span> : null}
      <ActionLink kind="inline" action={link} />
    </p>
  );
}
