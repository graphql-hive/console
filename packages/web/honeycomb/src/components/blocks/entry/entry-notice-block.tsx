import type { ReactElement, ReactNode } from 'react';
import {
  ActionLink,
  Button,
  Icon,
  type ButtonAction,
  type IconName,
  type LinkAction,
} from '@graphql-hive/honeycomb-primitives';
import { EntryCard } from './entry-card';
import { entryStyles } from './entry.css';

export type EntryNoticeBlockProps = {
  /**
   * `start` reads from the top with full-width buttons. `centered` is a stop on the way in, such as
   * Single sign-on: an icon, a heading and one button at its own width.
   */
  layout?: 'start' | 'centered';
  /** A 48px icon over the heading. Drawn for `centered` only. */
  icon?: IconName;
  title: ReactNode;
  /** A sentence in the voice of the title: "You are being redirected to Hive Console." */
  description?: ReactNode;
  /** What to do now, in plain text: "Please click on the link in the email we just sent you." */
  text?: ReactNode;
  /** A quieter line under the text: "If you don't receive an email, try again." */
  note?: ReactNode;
  /** A link out, such as to the docs. */
  link?: LinkAction;
  /** The first is `primary` unless it says otherwise, the rest `secondary`. */
  actions?: readonly ButtonAction[];
};

/**
 * What a signed-out page says when there is no form to fill: Figma's Provider sign-in, Verify
 * email and Single sign-on blocks, and the email sent state of Reset password.
 */
export function EntryNoticeBlock({
  layout = 'start',
  icon,
  title,
  description,
  text,
  note,
  link,
  actions,
}: EntryNoticeBlockProps): ReactElement {
  return (
    <EntryCard layout={layout}>
      {icon && layout === 'centered' ? (
        <span className={entryStyles.icon}>
          <Icon name={icon} size={48} />
        </span>
      ) : null}
      <div className={entryStyles.head}>
        <h2 className={entryStyles.heading}>{title}</h2>
        {description ? <p className={entryStyles.description}>{description}</p> : null}
      </div>
      {text ? <p className={entryStyles.text[layout]}>{text}</p> : null}
      {note ? <p className={entryStyles.note}>{note}</p> : null}
      {link ? (
        <div className={entryStyles.linkRow[layout]}>
          <ActionLink kind="external" action={link} />
        </div>
      ) : null}
      {actions?.length ? (
        <div className={entryStyles.actions[layout]}>
          {actions.map(({ label, variant, ...action }, index) => (
            <Button
              key={index}
              variant={variant ?? (index === 0 ? 'primary' : 'secondary')}
              {...action}
            >
              {label}
            </Button>
          ))}
        </div>
      ) : null}
    </EntryCard>
  );
}
