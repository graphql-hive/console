import type { ReactElement, ReactNode } from 'react';
import { Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { pageHeadStyles } from './page-head.css';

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
    <div className={pageHeadStyles.head} aria-busy={loading || undefined}>
      {back ? <Link kind="back" {...back} /> : null}
      {overline ? <p className={pageHeadStyles.overline}>{overline}</p> : null}
      <div className={pageHeadStyles.textSize[size]}>
        {loading ? (
          <div className={pageHeadStyles.titleLine[kind]}>
            <span className={pageHeadStyles.titleBar} />
          </div>
        ) : (
          <h1 className={pageHeadStyles.titleStyle[kind]}>{title}</h1>
        )}
        {lede || docsLink ? (
          <div className={pageHeadStyles.bodySize[size]}>
            {loading ? (
              <div className={pageHeadStyles.ledeLine[size]}>
                <span className={pageHeadStyles.ledeBar} />
              </div>
            ) : lede ? (
              <p className={pageHeadStyles.ledeSize[size]}>{lede}</p>
            ) : null}
            {docsLink ? <Link kind="external" {...docsLink} /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
