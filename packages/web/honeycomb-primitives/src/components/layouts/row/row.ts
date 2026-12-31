import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import type { Space } from '../../../styles/space';
import { rowStyles } from './row.css';

export type RowProps = {
  /** The space between children, as a step of the spacing scale. */
  gap: Space;
  /**
   * How children line up across the row, centered by default. `start` for a row whose children are
   * of different heights and read from the top, `baseline` for text of different sizes, `stretch`
   * for children that all take the row's height.
   */
  align?: 'center' | 'start' | 'baseline' | 'stretch';
  /** Lets children go onto another line when the row is too narrow, with the same gap between lines. */
  wrap?: boolean;
  /** The element to render, a `div` by default. */
  render?: useRender.RenderProp;
  children?: ReactNode;
};

/** Children side by side, centered vertically. */
export function Row({ gap, align, wrap, render, children }: RowProps): ReactElement {
  return useRender({
    defaultTagName: 'div',
    render,
    props: { className: rowStyles.row({ gap, align, wrap }), children },
  });
}
