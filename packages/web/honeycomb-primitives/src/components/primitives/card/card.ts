import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { cardStyles } from './card.css';

export type CardProps = {
  /**
   * `panel` is raised, `tray` is inset, and `open` has no surface but keeps a tray's inset so
   * their content lines up.
   */
  variant?: 'panel' | 'tray' | 'open';
  /** The element to render, a `div` by default. */
  render?: useRender.RenderProp;
  children?: ReactNode;
};

/** A surface for one group of content, stacked with an 8px gap. */
export function Card({ variant = 'panel', render, children }: CardProps): ReactElement {
  return useRender({
    defaultTagName: 'div',
    render,
    props: { className: cardStyles.card({ variant }), children },
  });
}
