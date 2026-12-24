import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { linkStyles } from './link.css';

export type LinkKind = 'internal' | 'external' | 'add' | 'inline' | 'back';

export type LinkProps = Omit<ComponentPropsWithoutRef<'a'>, 'className' | 'style' | 'children'> & {
  /**
   * `internal` goes to another console page, `external` to docs or another site, `add` starts
   * creating something, `inline` sits inside a sentence, and `back` returns to the list a page
   * came from.
   */
  kind?: LinkKind;
  /** The element to render, an `a` by default. Pass a router's link here. */
  render?: useRender.RenderProp;
  children: ReactNode;
};

/**
 * A link given as data, for a component that draws its own link. Without `href` or `render` it is a
 * button that looks like a link.
 */
export type LinkAction = Pick<LinkProps, 'href' | 'render' | 'onClick' | 'target' | 'rel'> & {
  label: ReactNode;
};

const trailing: Partial<Record<LinkKind, IconName>> = {
  internal: 'arrow-right',
  external: 'arrow-up-right',
  add: 'plus',
};

export const Link = forwardRef<HTMLElement, LinkProps>(function Link(
  { kind = 'internal', render, children, ...rest },
  ref,
) {
  const icon = trailing[kind];

  return useRender({
    defaultTagName: 'a',
    render,
    ref,
    props: {
      ...rest,
      className: linkStyles.link({ kind }),
      children: (
        <>
          {kind === 'back' ? <Icon name="caret-left" size={12} /> : null}
          {children}
          {icon ? <Icon name={icon} size={12} /> : null}
        </>
      ),
    },
  });
});

/** Draws a LinkAction. */
export const ActionLink = forwardRef<HTMLElement, { action: LinkAction; kind?: LinkKind }>(
  function ActionLink({ action: { label, render, ...rest }, kind }, ref) {
    const button = rest.href === undefined && !render;
    return (
      <Link ref={ref} kind={kind} render={button ? <button type="button" /> : render} {...rest}>
        {label}
      </Link>
    );
  },
);
