import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { space } from '@graphql-hive/design-tokens';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { Logo } from '../../foundations/logo/logo';
import { headerStyles } from './header.css';

/**
 * How far under its trigger a menu or panel opens, so it sits just below the bar: pass it as
 * `sideOffset`. `sm` is for the 28px buttons and the avatar, `md` for the ContextButton.
 */
export const headerOffset = { sm: space[3.5] + space[1], md: space[3] + space[1] } as const;

export type HeaderProps = {
  /** Where the logo goes. */
  homeHref?: string;
  /** The element to render for the logo link, an `a` by default. Pass a router's link here. */
  homeRender?: useRender.RenderProp;
  /** Names the logo link for assistive technology. */
  homeLabel: string;
  /** The place you are in: a ContextButton, wrapped in whatever it opens. */
  context: ReactNode;
  /** The Pins button, right beside the context. */
  pins?: ReactNode;
  /** A SearchTrigger. The header gives it its width. */
  search?: ReactNode;
  /** Icon buttons and the avatar at the end: feedback, activity, account. */
  children?: ReactNode;
};

/** The bar across the top of every page: logo, place, search and the account. */
export function Header({
  homeHref,
  homeRender,
  homeLabel,
  context,
  pins,
  search,
  children,
}: HeaderProps): ReactElement {
  const home = useRender({
    defaultTagName: 'a',
    render: homeRender,
    props: {
      href: homeHref,
      'aria-label': homeLabel,
      className: headerStyles.home,
      children: <Logo />,
    },
  });

  return (
    <header className={headerStyles.header}>
      {home}
      <Row gap={0.5}>
        {context}
        {pins}
      </Row>
      <div className={headerStyles.spacer} />
      {search ? <div className={headerStyles.search}>{search}</div> : null}
      {children}
    </header>
  );
}
