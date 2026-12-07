import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Status, type StatusProps } from '../status/status';
import { checksListStyles } from './checks-list.css';

export type CheckEntry = {
  /** What the check is about: "Remove User.legacyId". */
  title: string;
  /** Where it came from and when: "pr/1482 · 18 min ago". */
  meta?: ReactNode;
  /** How the check ended. */
  status: { tone: StatusProps['tone']; label: string };
  /** Where the row goes. The whole row is the link's click target. */
  href?: string;
  /** The router's link, such as TanStack's `<Link to="…" />`. Used with `href`. */
  render?: useRender.RenderProp;
};

export type ChecksListProps = {
  /** The latest schema checks, newest first. */
  items: readonly CheckEntry[];
};

type TitleProps = Pick<CheckEntry, 'title' | 'href' | 'render'>;

function Title({ title, href, render }: TitleProps): ReactElement {
  return useRender({
    defaultTagName: href === undefined ? 'span' : 'a',
    render: href === undefined ? undefined : render,
    props: {
      href,
      className: href === undefined ? checksListStyles.title : checksListStyles.link,
      children: title,
    },
  });
}

function ChecksListItem({ title, meta, status, href, render }: CheckEntry): ReactElement {
  return (
    <li className={checksListStyles.row}>
      <div className={checksListStyles.text}>
        <Title title={title} href={href} render={render} />
        {meta ? <span className={checksListStyles.meta}>{meta}</span> : null}
      </div>
      <span className={checksListStyles.status}>
        <Status tone={status.tone}>{status.label}</Status>
      </span>
    </li>
  );
}

/** The latest schema checks of a target: what each was about, where it came from and how it ended. */
export function ChecksList({ items }: ChecksListProps): ReactElement {
  return (
    <ul className={checksListStyles.list}>
      {items.map((item, index) => (
        <ChecksListItem key={index} {...item} />
      ))}
    </ul>
  );
}
