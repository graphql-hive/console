import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { ActionLink, type LinkAction } from '../link/link';
import { targetListStyles } from './target-list.css';

export type TargetEntry = {
  name: string;
  /** The hash of the target's latest schema version, such as "a91c0e4". */
  version?: string;
  /** Stands in for the version when the target has none: "No schema yet". */
  noVersion?: ReactNode;
  /** When the version was published and by whom: "12 min ago · Mira". */
  meta?: ReactNode;
  /** How many subgraphs the target has, in words: "15 subgraphs". Not shown at `s`. */
  subgraphs?: ReactNode;
  /** The target's graphs: how many, then their names. Not shown at `s`. */
  graphs?: { count: ReactNode; names: ReactNode };
  /** Fills the target's dot on the rail. Figma fills the last target, production. */
  filled?: boolean;
  /** Where the target goes. The whole entry is the link's click target. */
  href?: string;
  /** The router's link, such as TanStack's `<Link to="…" />`. Used with `href`. */
  render?: useRender.RenderProp;
};

export type TargetListProps = {
  /** `m` sets the targets side by side on a rail; `s` stacks name, version and time. */
  size?: 'm' | 's';
  items: readonly TargetEntry[];
  /** One line under the targets, such as what staging has and production does not. Not shown at `s`. */
  note?: ReactNode;
  /** A link after the note, such as Compare. */
  link?: LinkAction;
};

type NameProps = Pick<TargetEntry, 'name' | 'href' | 'render'>;

function Name({ name, href, render }: NameProps): ReactElement {
  return useRender({
    defaultTagName: href === undefined ? 'span' : 'a',
    render: href === undefined ? undefined : render,
    props: {
      href,
      className: href === undefined ? targetListStyles.name : targetListStyles.link,
      children: name,
    },
  });
}

type TargetListItemProps = TargetEntry & {
  size: NonNullable<TargetListProps['size']>;
  last: boolean;
};

function TargetListItem({
  size,
  last,
  name,
  version,
  noVersion,
  meta,
  subgraphs,
  graphs,
  filled = false,
  href,
  render,
}: TargetListItemProps): ReactElement {
  const wide = size === 'm';
  return (
    <li className={targetListStyles.item({ size })}>
      {wide ? (
        <span className={targetListStyles.rail} aria-hidden>
          <span className={targetListStyles.dot({ filled })} />
          {last ? null : <span className={targetListStyles.line} />}
        </span>
      ) : null}
      <Name name={name} href={href} render={render} />
      <span className={targetListStyles.version}>
        {version === undefined ? (
          noVersion ? (
            <span className={targetListStyles.count}>{noVersion}</span>
          ) : null
        ) : (
          <span className={targetListStyles.hash}>{version}</span>
        )}
        {meta ? <span className={targetListStyles.quiet}>{meta}</span> : null}
      </span>
      {wide && subgraphs ? <span className={targetListStyles.quiet}>{subgraphs}</span> : null}
      {wide && graphs ? (
        <span className={targetListStyles.graphs}>
          <span className={targetListStyles.count}>{graphs.count}</span>
          <span className={targetListStyles.code}>{graphs.names}</span>
        </span>
      ) : null}
    </li>
  );
}

/** The targets of one project: each with its latest schema version, and at `m` its subgraphs and graphs. */
export function TargetList({ size = 'm', items, note, link }: TargetListProps): ReactElement {
  return (
    <div className={targetListStyles.root}>
      <ul className={targetListStyles.list({ size })}>
        {items.map((item, index) => (
          <TargetListItem key={item.name} size={size} last={index === items.length - 1} {...item} />
        ))}
      </ul>
      {size === 'm' && (note || link) ? (
        <p className={targetListStyles.note}>
          {note}
          {link ? <ActionLink action={link} /> : null}
        </p>
      ) : null}
    </div>
  );
}
