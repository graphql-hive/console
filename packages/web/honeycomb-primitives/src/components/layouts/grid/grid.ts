import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { gridStyles } from './grid.css';

export type GridProps = {
  columns: 2 | 3 | 4;
  /** The space between cells in both directions: 3 is 12px, 4 is 16px, 6 is 24px, 8 is 32px. */
  gap: 3 | 4 | 6 | 8;
  /** `start` keeps each cell at its own height. Cells in a row are as tall as the tallest by default. */
  align?: 'stretch' | 'start';
  /** The element to render, a `div` by default. */
  render?: useRender.RenderProp;
  children?: ReactNode;
};

/** Children in equal columns, wrapping into rows. */
export function Grid({ columns, gap, align, render, children }: GridProps): ReactElement {
  return useRender({
    defaultTagName: 'div',
    render,
    props: { className: gridStyles.grid({ columns, gap, align }), children },
  });
}
