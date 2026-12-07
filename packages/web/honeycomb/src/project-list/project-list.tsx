import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Sparkline } from '../sparkline/sparkline';
import { Status, type StatusProps } from '../status/status';
import { projectListStyles } from './project-list.css';

export type ProjectEntry = {
  name: string;
  /** The line under the name, such as "Federation · 14 subgraphs". Not shown at `s`. */
  meta?: ReactNode;
  /** Requests over the period, oldest first. Not shown at `s`. */
  trend?: readonly number[];
  /** What the trend shows, for assistive technology. */
  trendLabel?: string;
  /** The request count, already formatted: "3.4M". Not shown at `s`. */
  requests?: ReactNode;
  /** The state of the project's schema checks. At `s` only the dot shows; the label is still read out. */
  status?: { tone: StatusProps['tone']; label: string };
  /** Where the row goes. The whole row is the link's click target. */
  href?: string;
  /** The router's link, such as TanStack's `<Link to="…" />`. Used with `href`. */
  render?: useRender.RenderProp;
};

export type ProjectListProps = {
  /** `full` for a block as wide as the page, `m` for half of it, `s` for a quarter. */
  size?: 'full' | 'm' | 's';
  items: readonly ProjectEntry[];
};

type NameProps = Pick<ProjectEntry, 'name' | 'href' | 'render'>;

function Name({ name, href, render }: NameProps): ReactElement {
  return useRender({
    defaultTagName: href === undefined ? 'span' : 'a',
    render: href === undefined ? undefined : render,
    props: {
      href,
      className: href === undefined ? projectListStyles.name : projectListStyles.link,
      children: name,
    },
  });
}

type ProjectListItemProps = ProjectEntry & { size: NonNullable<ProjectListProps['size']> };

function ProjectListItem({
  size,
  name,
  meta,
  trend,
  trendLabel,
  requests,
  status,
  href,
  render,
}: ProjectListItemProps): ReactElement {
  return (
    <li className={projectListStyles.row({ size })}>
      <div className={projectListStyles.title({ size })}>
        <Name name={name} href={href} render={render} />
        {size !== 's' && meta ? <span className={projectListStyles.meta}>{meta}</span> : null}
      </div>
      {size === 's' ? null : (
        <>
          <span className={projectListStyles.trend({ size })}>
            {trend ? <Sparkline data={trend} width="fill" label={trendLabel} /> : null}
          </span>
          <span className={projectListStyles.requests({ size })}>{requests}</span>
        </>
      )}
      <span className={projectListStyles.status({ size })}>
        {status ? (
          <Status tone={status.tone} labelHidden={size === 's'}>
            {status.label}
          </Status>
        ) : null}
      </span>
    </li>
  );
}

/** The projects of an organization: name, a week of requests and the state of its checks. */
export function ProjectList({ size = 'full', items }: ProjectListProps): ReactElement {
  return (
    <ul className={projectListStyles.list}>
      {items.map(item => (
        <ProjectListItem key={item.name} size={size} {...item} />
      ))}
    </ul>
  );
}
