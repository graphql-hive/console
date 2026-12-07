import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import type { RowLink } from './row-link';
import { rowTitleStyles } from './row-title.css';

export type RowTitleProps = RowLink & {
  /** The text style: `heading` for a row's name, `title` for a larger one, `bodyDense` for a compact row, `code` and `codeSmall` for an identifier. */
  variant?: keyof typeof rowTitleStyles.text;
  children: ReactNode;
};

/**
 * The name of a row in a list block. With `href` it is a link whose click target is the whole row,
 * so the row must be `position: relative`.
 */
export function RowTitle({
  variant = 'heading',
  href,
  render,
  children,
}: RowTitleProps): ReactElement {
  const link = href !== undefined || render !== undefined;
  return useRender({
    defaultTagName: link ? 'a' : 'span',
    render: link ? render : undefined,
    props: {
      href,
      className: link ? rowTitleStyles.link[variant] : rowTitleStyles.text[variant],
      children,
    },
  });
}
