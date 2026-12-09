import type { ReactElement, ReactNode } from 'react';
import { Button, type ButtonProps } from '@graphql-hive/honeycomb-primitives';
import { PageHead } from '../page-head/page-head';
import { notHereStyles } from './not-here.css';

/** One way on. Give `href` for somewhere to go, `onClick` for something to do. */
export type NotHereAction = Pick<ButtonProps, 'href' | 'onClick' | 'disabled'> & {
  label: string;
};

export type NotHereErrorId = {
  /** Names the value: "Error ID". */
  label: string;
  /** The ID support can look the failure up by. */
  value: string;
  /** The copy button: "Copy", or "Copied" for a moment after the host has copied it. */
  copyLabel: string;
  onCopy: () => void;
};

export type NotHereProps = {
  /** What is missing or what happened, as a sentence: "This project isn't here." */
  title: ReactNode;
  /** The likely reason, in a sentence or two. */
  lede: ReactNode;
  /** For a failed request: the ID to give support, with a button that copies it. */
  errorId?: NotHereErrorId;
  /** The ways on. The first is the one to take; the rest are quieter. */
  actions: readonly NotHereAction[];
};

/**
 * The body of a page when the thing in the address is missing or the page failed: a statement, the
 * likely reason and a way on. It sits in the page layout that still applies.
 */
export function NotHere({ title, lede, errorId, actions }: NotHereProps): ReactElement {
  return (
    <div className={notHereStyles.root}>
      <PageHead titleKind="statement" title={title} lede={lede} />
      {errorId ? (
        <div className={notHereStyles.errorId}>
          <span className={notHereStyles.errorIdLabel}>{errorId.label}</span>
          <code className={notHereStyles.errorIdValue}>{errorId.value}</code>
          <Button variant="ghost" size="sm" onClick={errorId.onCopy}>
            {errorId.copyLabel}
          </Button>
        </div>
      ) : null}
      <div className={notHereStyles.actions}>
        {actions.map(({ label, ...action }, index) => (
          <NotHereActionButton key={label} label={label} first={index === 0} {...action} />
        ))}
      </div>
    </div>
  );
}

function NotHereActionButton({
  label,
  first,
  ...action
}: NotHereAction & { first: boolean }): ReactElement {
  return (
    <Button variant={first ? 'secondary' : 'ghost'} {...action}>
      {label}
    </Button>
  );
}
