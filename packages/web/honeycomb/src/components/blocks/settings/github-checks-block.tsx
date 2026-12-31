import type { ReactElement, ReactNode } from 'react';
import { Button, Link, type LinkAction } from '@graphql-hive/honeycomb-primitives';
import { type BlockProps } from '../block/block';
import { SettingsBlock } from './settings-block';
import { githubChecksBlockStyles as styles } from './github-checks-block.css';
import { settingsBlockStyles } from './settings-block.css';

export type GitHubChecksBlockLabels = {
  /** The block's name: "GitHub checks". */
  title: string;
  /** Why the project name helps. */
  description: ReactNode;
  /** Names the check as it is: "Now". */
  now: string;
  /** Names the check as it would be: "After". */
  after: string;
  /** The button: "Use the project name". */
  use: string;
  /** Under the button: that it can't be switched back. */
  note: ReactNode;
  /** For `not-connected`: that GitHub isn't connected, and where to connect it. */
  notConnected: ReactNode;
  /** For `view-only`: the permission that changing the name needs. */
  viewOnly: ReactNode;
  /** For `on`: the status, "On". */
  on: string;
  /** For `on`: that the project name is in use and stays. */
  onDescription: ReactNode;
};

export type GitHubChecksBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /**
   * `connected` offers the change, `on` is after it was made, `not-connected` is an organization
   * without GitHub, `view-only` is someone who can't change it, `loading` has the button off.
   */
  state?: 'connected' | 'on' | 'not-connected' | 'view-only' | 'loading';
  /** The check's name on GitHub as it is, and as it is with the project name in it. */
  names: { now: string; after: string };
  onUse: () => void;
  /** The change is on its way: the button can't be pressed again. */
  busy?: boolean;
  /** For `not-connected`: where GitHub is connected, the organization's settings. */
  link?: LinkAction;
  labels: GitHubChecksBlockLabels;
};

/**
 * Figma's GitHub checks block on project Settings: puts the project's name in its check names on
 * GitHub, once and for good.
 */
export function GitHubChecksBlock({
  state = 'connected',
  names,
  onUse,
  busy = false,
  link,
  labels,
  ...style
}: GitHubChecksBlockProps): ReactElement {
  const offers = state === 'connected' || state === 'loading';
  return (
    <SettingsBlock
      {...style}
      label={labels.title}
      status={state === 'on' ? { tone: 'success', label: labels.on } : undefined}
      description={
        state === 'on'
          ? labels.onDescription
          : state === 'not-connected'
            ? labels.notConnected
            : labels.description
      }
      align="start"
    >
      {state === 'on' ? <p className={styles.name}>{names.after}</p> : null}
      {offers || state === 'view-only' ? (
        <dl className={styles.names}>
          <dt className={styles.cell}>{labels.now}</dt>
          <dd className={styles.cell}>{names.now}</dd>
          <dt className={styles.cell}>{labels.after}</dt>
          <dd className={styles.cell}>{names.after}</dd>
        </dl>
      ) : null}
      {offers || state === 'not-connected' ? (
        <Button
          variant="secondary"
          size="sm"
          disabled={state !== 'connected' || busy}
          onClick={onUse}
        >
          {labels.use}
        </Button>
      ) : null}
      {offers ? <p className={settingsBlockStyles.text}>{labels.note}</p> : null}
      {state === 'view-only' ? <p className={settingsBlockStyles.text}>{labels.viewOnly}</p> : null}
      {state === 'not-connected' && link ? (
        <Link href={link.href} render={link.render} onClick={link.onClick}>
          {link.label}
        </Link>
      ) : null}
    </SettingsBlock>
  );
}
