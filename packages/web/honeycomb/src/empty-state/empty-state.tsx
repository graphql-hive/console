import type { ReactElement, ReactNode } from 'react';
import { Button } from '../button/button';
import { EmptyHive } from './empty-hive';
import * as styles from './empty-state.css';

export type EmptyStateProps = {
  /** `page` fills a page's content under its Page head. `block` goes inside a block. */
  size?: 'page' | 'block';
  title: string;
  /** One or two sentences: what will show up here, and how to add the first one. */
  children: ReactNode;
  /**
   * Leave it out for the hive: with the bee flying on a page, still in a block. Pass `false` for no
   * illustration, or another illustration for a page.
   */
  illustration?: ReactNode;
  /** The way to add the first one. A primary button. */
  action?: { label: string; onClick: () => void };
  /** Opens the docs in a new tab. */
  docsLink?: { label: string; href: string };
  /** Steps or a snippet under the actions, for something that is set up outside the console. */
  setUp?: ReactNode;
};

/**
 * What a page or a block shows when there is nothing to list yet. For a filter with no matches use
 * `BlockMessage` instead.
 */
export function EmptyState({
  size = 'page',
  title,
  children,
  illustration,
  action,
  docsLink,
  setUp,
}: EmptyStateProps): ReactElement {
  const Title = size === 'page' ? 'h2' : 'h3';
  const buttonSize = size === 'page' ? 'md' : 'sm';

  return (
    <div className={styles.state[size]}>
      {illustration === undefined ? (
        <EmptyHive size={size} animated={size === 'page'} />
      ) : (
        illustration || null
      )}
      <div className={styles.textSize[size]}>
        <Title className={styles.titleSize[size]}>{title}</Title>
        <p className={styles.bodySize[size]}>{children}</p>
      </div>
      {action || docsLink ? (
        <div className={styles.actions}>
          {action ? (
            <Button variant="primary" size={buttonSize} onClick={action.onClick}>
              {action.label}
            </Button>
          ) : null}
          {docsLink ? (
            <Button
              variant="ghost"
              size={buttonSize}
              nativeButton={false}
              render={<a href={docsLink.href} target="_blank" rel="noreferrer" />}
            >
              {docsLink.label}
            </Button>
          ) : null}
        </div>
      ) : null}
      {setUp ? <div className={styles.setUpSize[size]}>{setUp}</div> : null}
    </div>
  );
}
