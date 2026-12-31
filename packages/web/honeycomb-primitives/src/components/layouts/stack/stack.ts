import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import type { Space } from '../../../styles/space';
import { stackStyles } from './stack.css';

export type StackProps = {
  /** The space between children, as a step of the spacing scale. */
  gap: Space;
  /** `start` keeps each child at its own width. Children fill the width by default. */
  align?: 'stretch' | 'start';
  /** The element to render, a `div` by default. */
  render?: useRender.RenderProp;
  children?: ReactNode;
};

/** Children one under another, each filling the width. */
export function Stack({ gap, align, render, children }: StackProps): ReactElement {
  return useRender({
    defaultTagName: 'div',
    render,
    props: { className: stackStyles.stack({ gap, align }), children },
  });
}
