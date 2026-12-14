import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { ActionLink, Button, type LinkAction } from '@graphql-hive/honeycomb-primitives';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { Logo } from '../../foundations/logo/logo';
import { pageStyles } from './page.css';

export type ShellProps = {
  /** The `Header`. */
  header?: ReactNode;
  /** The `Sidebar`. A Shell with a Header and no Sidebar keeps the Sidebar's room. */
  sidebar?: ReactNode;
  /** One page layout: `PageWide`, `PageArticle`, `PageRail` or `PageFull`. In a router, the Outlet. */
  children: ReactNode;
};

/**
 * The window: the Header on top, then the Sidebar beside the page. It stays mounted while the
 * page layout inside it changes.
 */
export function Shell({ header, sidebar, children }: ShellProps): ReactElement {
  return (
    <div className={pageStyles.page}>
      {header}
      <div className={pageStyles.body}>
        {sidebar ? (
          <div className={pageStyles.nav}>{sidebar}</div>
        ) : header ? (
          <div className={pageStyles.navRoom} />
        ) : null}
        {children}
      </div>
    </div>
  );
}

type Scrolling = {
  /** The `PageToolbar`. It stays at the top right while the page scrolls. */
  toolbar?: ReactNode;
  /**
   * Names the page's scroller for the router's scroll restoration: it is written as
   * `data-scroll-restoration-id` on the element that scrolls.
   */
  scrollId?: string;
};

type FrameProps = Scrolling & {
  layout: 'wide' | 'article' | 'rail';
  children: ReactNode;
};

/** What the scrolling layouts share: the scroller, with the toolbar's row over the page. */
function Frame({ layout, toolbar, scrollId, children }: FrameProps): ReactElement {
  return (
    <Scroller
      className={pageStyles.scrollArea}
      viewportClassName={pageStyles.scroller.chrome}
      focusable={false}
      scrollId={scrollId}
      pageLayout={layout}
    >
      <main className={pageStyles.main}>
        <div className={pageStyles.toolbarRow}>
          <div className={pageStyles.toolbar}>{toolbar}</div>
        </div>
        {children}
      </main>
    </Scroller>
  );
}

type HeadRowProps = {
  layout: keyof typeof pageStyles.headRow;
  head?: ReactNode;
  bar?: ReactNode;
  children: ReactNode;
};

// As Figma's layouts: a head with a bar under it is a row of its own over the blocks. Without a
// bar the head is the first of the blocks, 48px over the next.
function HeadAndContent({ layout, head, bar, children }: HeadRowProps): ReactElement {
  return bar ? (
    <>
      <div className={pageStyles.headRow[layout]}>
        {head}
        {bar}
      </div>
      <div className={pageStyles.content}>{children}</div>
    </>
  ) : (
    <div className={pageStyles.content}>
      {head}
      {children}
    </div>
  );
}

/** For a page outside any organization. `label` names the close button for assistive technology. */
export type PageClose = { label: string; onClick: () => void };

type ClosedFrameProps = Pick<Scrolling, 'scrollId'> & {
  layout: 'wide' | 'article';
  close: PageClose;
  children: ReactNode;
};

/** A page outside the `Shell`: a close button takes the toolbar's place, and Escape closes too. */
function ClosedFrame({ layout, close, scrollId, children }: ClosedFrameProps): ReactElement {
  const onClose = close.onClick;
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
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

  return (
    <div ref={root} className={pageStyles.page}>
      <Scroller
        className={pageStyles.scrollArea}
        viewportClassName={pageStyles.scroller[layout === 'wide' ? 'bareWide' : 'bare']}
        focusable={false}
        scrollId={scrollId}
      >
        <main className={pageStyles.main}>
          <div className={pageStyles.closeRow[layout]}>
            <div className={pageStyles.toolbar}>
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
          {children}
        </main>
      </Scroller>
    </div>
  );
}

export type PageWideProps = Scrolling & {
  /** The `PageHead`. */
  head?: ReactNode;
  /** Controls for the whole page, under the head. */
  bar?: ReactNode;
  /** The page's blocks, 48px apart. */
  children: ReactNode;
  /**
   * A 301px column beside the blocks, under the head: what a ticket, a check or a channel is, in
   * a tray. It goes under the blocks in a narrow window.
   */
  aside?: ReactNode;
  /**
   * `wide` makes the aside 380px, for a rail that holds threads beside a diff. `half` splits the
   * page evenly and keeps the aside in view while the blocks scroll, for a form beside its preview.
   */
  asideWidth?: 'default' | 'wide' | 'half';
  /**
   * For a page outside any organization, such as Manage instance: pass this, leave `toolbar` out
   * and render the page outside the `Shell`. A close button takes the toolbar's place, and Escape
   * closes too.
   */
  close?: PageClose;
};

/** One column as wide as the window allows: overviews with tables, Insights, dashboards. */
export function PageWide({
  head,
  bar,
  aside,
  asideWidth = 'default',
  close,
  children,
  ...frame
}: PageWideProps): ReactElement {
  const content = (
    <HeadAndContent layout="wide" head={head} bar={bar}>
      {aside ? (
        <div className={pageStyles.withAside}>
          <div className={pageStyles.beside}>{children}</div>
          <div
            className={pageStyles.aside}
            {...(asideWidth === 'default' ? {} : { [`data-${asideWidth}`]: '' })}
          >
            {aside}
          </div>
        </div>
      ) : (
        children
      )}
    </HeadAndContent>
  );
  return close ? (
    <ClosedFrame layout="wide" close={close} scrollId={frame.scrollId}>
      {content}
    </ClosedFrame>
  ) : (
    <Frame layout="wide" {...frame}>
      {content}
    </Frame>
  );
}

export type PageArticleProps = Scrolling & {
  head?: ReactNode;
  bar?: ReactNode;
  /** `MarginNote`s for the 264px column beside the reading column. */
  notes?: ReactNode;
  /**
   * For a page outside any organization, such as Profile settings: pass this, leave `toolbar` out
   * and render the page outside the `Shell`. The column is centered, a close button takes the
   * toolbar's place, and Escape closes too.
   */
  close?: PageClose;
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
  toolbar,
  scrollId,
}: PageArticleProps): ReactElement {
  const column = (
    <div className={pageStyles.articleMain}>
      <HeadAndContent layout="article" head={head} bar={bar}>
        {children}
      </HeadAndContent>
    </div>
  );

  if (close) {
    return (
      <ClosedFrame layout="article" close={close} scrollId={scrollId}>
        <div className={pageStyles.centeredColumns}>{column}</div>
      </ClosedFrame>
    );
  }

  return (
    <Frame layout="article" toolbar={toolbar} scrollId={scrollId}>
      <div className={pageStyles.articleColumns}>
        {column}
        {notes ? <div className={pageStyles.notes}>{notes}</div> : null}
      </div>
    </Frame>
  );
}

export type PageRailProps = Scrolling & {
  /** Controls that scope or filter the whole page, across both columns. */
  bar?: ReactNode;
  /** The 272px index or contents column. */
  rail: ReactNode;
  /** The page's blocks, 48px apart, beside the rail. */
  children: ReactNode;
};

/** An index or contents rail beside the content: the schema's type index, long reports. */
export function PageRail({ bar, rail, children, ...frame }: PageRailProps): ReactElement {
  return (
    <Frame layout="rail" {...frame}>
      {bar ? <div className={pageStyles.headRow.rail}>{bar}</div> : null}
      <div className={pageStyles.railColumns}>
        <div className={pageStyles.rail}>
          <Scroller focusable={false}>{rail}</Scroller>
        </div>
        <div className={pageStyles.railContent}>{children}</div>
      </div>
    </Frame>
  );
}

export type PageFullProps = {
  /** The `PageToolbar`, at the end of the bar's row. */
  toolbar?: ReactNode;
  /** Controls for the whole page, in the row the toolbar sits in. */
  bar?: ReactNode;
  /** What fills the rest of the window: an editor, a canvas, panes side by side. It scrolls on its own. */
  children: ReactNode;
};

/** A page that fills the window and doesn't scroll: the Laboratory, a schema explorer, a trace. */
export function PageFull({ toolbar, bar, children }: PageFullProps): ReactElement {
  return (
    <main data-hc-page="full" className={pageStyles.fullMain}>
      <div className={pageStyles.fullBarRow}>
        <div className={pageStyles.fullBar}>{bar}</div>
        {toolbar}
      </div>
      <div className={pageStyles.fullContent}>{children}</div>
    </main>
  );
}

export type PageFocusProps = {
  labels: {
    /** Names the logo for assistive technology: "Hive". */
    logo: string;
  };
  /** A way back, beside the logo: "Back to sign in". */
  back?: LinkAction;
  /** The signed-in account and its way out. */
  account?: { email: ReactNode; signOut: { label: string; onClick: () => void } };
  /** One task, in a centered 480px column. */
  children: ReactNode;
};

/**
 * A page with no Header or Sidebar, for what a person meets before they are inside an
 * organization: create organization, join, accept a transfer.
 */
export function PageFocus({ labels, back, account, children }: PageFocusProps): ReactElement {
  return (
    <div className={pageStyles.page}>
      <div className={pageStyles.focusBar}>
        <Logo kind="mark" label={labels.logo} />
        {back ? <ActionLink kind="back" action={back} /> : null}
        {account ? (
          <div className={pageStyles.focusAccount}>
            <span className={pageStyles.focusEmail}>{account.email}</span>
            <Button size="sm" variant="secondary" onClick={account.signOut.onClick}>
              {account.signOut.label}
            </Button>
          </div>
        ) : null}
      </div>
      <main className={pageStyles.focusBody}>
        <div className={pageStyles.focusContent}>{children}</div>
      </main>
    </div>
  );
}

export type PageEntryBrand = {
  /** Names the logo for assistive technology: "Hive". */
  logoLabel: string;
  /** The pitch: "Open-source GraphQL management platform". */
  title: ReactNode;
  body?: ReactNode;
  /** Ways out to the docs and the source, at the foot of the panel. */
  links?: readonly LinkAction[];
};

export type PageEntryProps = (
  | {
      /** Signed out: the brand panel beside the content. The panel hides in a window under 1024px. */
      chrome: 'brand';
      brand: PageEntryBrand;
    }
  | {
      /** Signed in but not yet inside an organization: the `Header` on top, with no Sidebar. */
      chrome: 'header';
      header: ReactNode;
    }
) & {
  /** One block, in a centered 400px column: a sign-in form, an invitation. */
  children: ReactNode;
};

function BrandLink(link: LinkAction): ReactElement {
  return <ActionLink kind="external" action={link} />;
}

function BrandPanel({ logoLabel, title, body, links }: PageEntryBrand): ReactElement {
  return (
    <div className={pageStyles.brand}>
      <Logo kind="wordmark" label={logoLabel} />
      <div className={pageStyles.pitch}>
        <p className={pageStyles.pitchTitle}>{title}</p>
        {body ? <p className={pageStyles.pitchBody}>{body}</p> : null}
      </div>
      <div className={pageStyles.brandLinks}>
        {links?.map((link, index) => <BrandLink key={index} {...link} />)}
      </div>
    </div>
  );
}

/** The layout for pages outside the app shell: sign in, sign up, an invitation. */
export function PageEntry(props: PageEntryProps): ReactElement {
  const main = (
    <main className={pageStyles.entryMain}>
      <div className={pageStyles.entryContent}>{props.children}</div>
    </main>
  );
  return props.chrome === 'header' ? (
    <div className={pageStyles.page}>
      {props.header}
      {main}
    </div>
  ) : (
    <div className={pageStyles.entry}>
      <BrandPanel {...props.brand} />
      {main}
    </div>
  );
}
