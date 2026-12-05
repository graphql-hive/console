import type { ReactElement, ReactNode } from 'react';
import { Link, type LinkProps } from '../link/link';
import * as styles from './page-head.css';

export type PageHeadProps = {
  /** `hero` is for the page a place opens on. Everything else is `report`. */
  size?: 'report' | 'hero';
  /**
   * `statement` is a sentence the app says, set in the serif. `name` is a place name such as
   * Dashboard, set in the sans.
   */
  titleKind?: 'name' | 'statement';
  /**
   * The page and its scope, such as "Schema · Last 7 days". Never the location: the Context button
   * already shows the organization, project and target.
   */
  overline?: string;
  title: ReactNode;
  /** A sentence or two under the headline. */
  lede?: ReactNode;
  /** A docs link under the lede. */
  docsLink?: LinkProps;
  /** A link above the overline, on a page opened from a list. It goes back to that list. */
  back?: LinkProps;
  /** Stands bars in for the headline and the lede, when they are made from data. */
  loading?: boolean;
};

/** The top of a page: overline, headline, lede and an optional docs link. */
export function PageHead({
  size = 'report',
  titleKind = 'statement',
  overline,
  title,
  lede,
  docsLink,
  back,
  loading = false,
}: PageHeadProps): ReactElement {
  const kind = `${size}-${titleKind}` as const;

  return (
    <div className={styles.head} aria-busy={loading || undefined}>
      {back ? <Link kind="back" {...back} /> : null}
      {overline ? <p className={styles.overline}>{overline}</p> : null}
      <div className={styles.textSize[size]}>
        {loading ? (
          <div className={styles.titleLine[kind]}>
            <span className={styles.titleBar} />
          </div>
        ) : (
          <h1 className={styles.titleStyle[kind]}>{title}</h1>
        )}
        {lede || docsLink ? (
          <div className={styles.bodySize[size]}>
            {loading ? (
              <div className={styles.ledeLine[size]}>
                <span className={styles.ledeBar} />
              </div>
            ) : lede ? (
              <p className={styles.ledeSize[size]}>{lede}</p>
            ) : null}
            {docsLink ? <Link kind="external" {...docsLink} /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
