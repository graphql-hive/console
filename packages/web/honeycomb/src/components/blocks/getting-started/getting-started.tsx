import type { ReactElement, ReactNode } from 'react';
import { Icon } from '../../foundations/icon/icon';
import { ActionLink, type LinkAction, type LinkKind } from '../../primitives/link/link';
import { Block } from '../block/block';
import { gettingStartedStyles } from './getting-started.css';

export type GettingStartedStep = {
  /** With its number when the steps are counted: "1 · Create a project". */
  title: string;
  /** What the step does, in one or two sentences. */
  body: ReactNode;
  /**
   * `next` is the first step not done yet, `to-do` the rest, and `done` shows `doneText` with a
   * check and no link. A note that can't be ticked off stays `to-do`.
   */
  state?: 'to-do' | 'next' | 'done';
  /** What is now true, in place of the body once the step is done. */
  doneText?: ReactNode;
  /** Where the step is done, or its docs. `kind` is `internal` unless given. */
  link?: LinkAction & { kind?: Extract<LinkKind, 'internal' | 'external' | 'add'> };
};

export type GettingStartedProps = {
  /** The row's heading: "Getting started". */
  label: string;
  /** How far along the steps are: "2 of 4 done". */
  meta?: ReactNode;
  /** Removes the row for this person: `{ label: 'Hide', onClick }`. */
  hide?: LinkAction;
  /** Three or four steps or notes, in order. */
  steps: readonly GettingStartedStep[];
};

function GettingStartedItem({
  title,
  body,
  state = 'to-do',
  doneText,
  link,
}: GettingStartedStep): ReactElement {
  const done = state === 'done';
  const edge = state === 'next' ? 'next' : 'rest';
  const bodyStyle = gettingStartedStyles.body[done ? 'done' : 'open'];
  return (
    <li
      className={gettingStartedStyles.step[edge]}
      aria-current={state === 'next' ? 'step' : undefined}
    >
      <span className={gettingStartedStyles.title}>
        {done ? (
          <span className={gettingStartedStyles.check}>
            <Icon name="check-circle" />
          </span>
        ) : null}
        {title}
      </span>
      <span className={bodyStyle}>{done ? (doneText ?? body) : body}</span>
      {link && !done ? <ActionLink kind={link.kind} action={link} /> : null}
    </li>
  );
}

/**
 * The onboarding row at the top of a dashboard: the steps to set an organization up, or a few
 * notes for someone who joined one. It lines up with the blocks under it but is not one of them.
 */
export function GettingStarted({ label, meta, hide, steps }: GettingStartedProps): ReactElement {
  return (
    <Block
      variant="open"
      label={label}
      meta={meta}
      control={hide ? <ActionLink kind="inline" action={hide} /> : undefined}
    >
      <ol className={gettingStartedStyles.steps}>
        {steps.map((step, index) => (
          <GettingStartedItem key={index} {...step} />
        ))}
      </ol>
    </Block>
  );
}
