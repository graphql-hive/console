import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Icon, type IconName } from '../icon/icon';
import * as styles from './link.css';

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
      className: styles.link({ kind }),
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
