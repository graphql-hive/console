import { cloneElement, type Key, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { mergeProps } from '@base-ui/react/merge-props';

/** Makes a row a link, so it can be opened in a new tab and its address copied. */
export type RowLink = {
  /** Where the row goes. */
  href?: string;
  /** The element to render for the link, an `a` by default. Pass a router's link here. */
  render?: ReactElement<Record<string, unknown>>;
};

/** A click that goes to the row's place here. Any other click opens it somewhere else, which is the browser's job. */
export const isPlainClick = (event: MouseEvent): boolean =>
  event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

/** A row's element: its link when it has one, a `div` when it doesn't. */
export function rowElement(
  { href, render }: RowLink,
  key: Key | undefined,
  props: Record<string, unknown>,
  children: ReactNode,
): ReactElement {
  if (href === undefined && !render) {
    return (
      <div key={key} {...props}>
        {children}
      </div>
    );
  }
  // oxlint-disable-next-line jsx-a11y/anchor-has-content -- the row's content is passed below
  const link = render ?? <a />;
  return cloneElement(
    link,
    {
      // Merged, so a host's link keeps its own `onClick` and `className` beside the row's.
      ...mergeProps<'a'>(link.props, { draggable: false, ...props }),
      key,
      ...(href === undefined ? {} : { href }),
    },
    children,
  );
}
