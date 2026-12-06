import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { Button } from '../button/button';
import * as styles from './page.css';

type Chrome = {
  /** The `Header`. */
  header?: ReactNode;
  /** The `Sidebar`. */
  sidebar?: ReactNode;
  /** The `PageToolbar`. It stays at the top right while the page scrolls. */
  toolbar?: ReactNode;
};

type FrameProps = Chrome & {
  /** Keeps the Sidebar's room when it is collapsed. */
  fixedNav?: boolean;
  children: ReactNode;
};

/** What the three layouts share: the Header on top, then the Sidebar beside the scrolling page. */
function Frame({ header, sidebar, toolbar, fixedNav = false, children }: FrameProps): ReactElement {
  return (
    <div className={styles.page}>
      {header}
      <div className={styles.body}>
        {sidebar ? (
          <div className={fixedNav ? styles.nav.fixed : styles.nav.hug}>{sidebar}</div>
        ) : null}
        <div className={styles.scroller.chrome}>
          <main className={styles.main}>
            <div className={styles.toolbarRow}>
              <div className={styles.toolbar}>{toolbar}</div>
            </div>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

type HeadRowProps = { layout: keyof typeof styles.headRow; head?: ReactNode; bar?: ReactNode };

function HeadRow({ layout, head, bar }: HeadRowProps): ReactElement | null {
  return head || bar ? (
    <div className={styles.headRow[layout]}>
      {head}
      {bar}
    </div>
  ) : null;
}

export type PageWideProps = Chrome & {
  /** The `PageHead`. */
  head?: ReactNode;
  /** Controls for the whole page, under the head. */
  bar?: ReactNode;
  /** The page's blocks, 48px apart. */
  children: ReactNode;
};

/** One column as wide as the window allows: overviews with tables, Insights, dashboards. */
export function PageWide({ head, bar, children, ...chrome }: PageWideProps): ReactElement {
  return (
    <Frame {...chrome}>
      <HeadRow layout="wide" head={head} bar={bar} />
      <div className={styles.content}>{children}</div>
    </Frame>
  );
}

export type PageArticleProps = Chrome & {
  head?: ReactNode;
  bar?: ReactNode;
  /** `MarginNote`s for the 264px column beside the reading column. */
  notes?: ReactNode;
  /**
   * For a page outside any organization, such as Profile settings: pass this and leave `header`,
   * `sidebar` and `toolbar` out. The column is centered, a close button takes the toolbar's place,
   * and Escape closes too. `label` names the close button for assistive technology.
   */
  close?: { label: string; onClick: () => void };
  /** The page's blocks, 48px apart, in a 760px reading column. */
  children: ReactNode;
};

/** A reading page: a 760px column with margin notes beside it. Overviews and first day. */
export function PageArticle({
  head,
  bar,
  notes,
  close,
  children,
  ...chrome
}: PageArticleProps): ReactElement {
  const onClose = close?.onClick;
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onClose) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      // A menu or dialog that is open takes the Escape. They render outside the page.
      const inPage = event.target === document.body || root.current?.contains(event.target as Node);
      if (event.key === 'Escape' && inPage && !event.defaultPrevented) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const column = (
    <div className={styles.articleMain}>
      <HeadRow layout="article" head={head} bar={bar} />
      <div className={styles.content}>{children}</div>
    </div>
  );

  if (close) {
    return (
      <div ref={root} className={styles.page}>
        <div className={styles.scroller.bare}>
          <main className={styles.main}>
            <div className={styles.toolbarRow}>
              <div className={styles.toolbar}>
                <Button
                  iconOnly
                  variant="ghost"
                  size="sm"
                  icon="x"
                  label={close.label}
                  onClick={close.onClick}
                />
              </div>
            </div>
            <div className={styles.centeredColumns}>{column}</div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <Frame {...chrome} fixedNav>
      <div className={styles.articleColumns}>
        {column}
        {notes ? <div className={styles.notes}>{notes}</div> : null}
      </div>
    </Frame>
  );
}

export type PageRailProps = Chrome & {
  /** Controls that scope or filter the whole page, across both columns. */
  bar?: ReactNode;
  /** The 272px index or contents column. */
  rail: ReactNode;
  /** The page's blocks, 48px apart, beside the rail. */
  children: ReactNode;
};

/** An index or contents rail beside the content: the schema's type index, long reports. */
export function PageRail({ bar, rail, children, ...chrome }: PageRailProps): ReactElement {
  return (
    <Frame {...chrome}>
      <HeadRow layout="rail" bar={bar} />
      <div className={styles.railColumns}>
        <div className={styles.rail}>{rail}</div>
        <div className={styles.railContent}>{children}</div>
      </div>
    </Frame>
  );
}
