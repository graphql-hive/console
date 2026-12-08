import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import type { Space } from '../../../styles/space';
import { rowStyles } from './row.css';

export type RowProps = {
  /** The space between children, as a step of the spacing scale. */
  gap: Space;
  /** The element to render, a `div` by default. */
  render?: useRender.RenderProp;
  children?: ReactNode;
};

/** Children side by side, centered vertically. */
export function Row({ gap, render, children }: RowProps): ReactElement {
  return useRender({
    defaultTagName: 'div',
    render,
    props: { className: rowStyles.row({ gap }), children },
  });
}
