import type { MouseEvent, ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Count, Icon, Menu, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { MenuEmptyState } from '../../floating/menu/menu-panel';
import { skeletonStyles } from '../../../styles/skeleton.css';
import { barStyles } from '../../data/bars/bar.css';
import { typeIndexStyles as styles } from './type-index.css';

export type TypeIndexEntry = {
  /** The type's page. */
  href: string;
  /** The router's link, such as TanStack's `<Link to="…" />`. Used with `href`. */
  render?: useRender.RenderProp;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  /** The type's name: "User". */
  name: string;
  /** What kind of type it is, in the schema's words: "type", "input", "enum". */
  kind: string;
  /** What the list is sorted by, already formatted: "486.0K" requests, or "3 of 14" fields. */
  value?: ReactNode;
  /** The filled part of the bar, from 0 to 1. Leave it out when there is no usage to show. */
  share?: number;
  /** The type the page is showing. */
  current?: boolean;
};

export type TypeIndexGroup = {
  /** Must be unique in the index. */
  id: string;
  /** The kind in the plural: "Objects". */
  label: string;
  /** How many types the group has, which can be more than it lists. */
  count: ReactNode;
  items: readonly TypeIndexEntry[];
};

export type TypeIndexView = 'list' | 'grouped';

export type TypeIndexLabels = {
  /** Names the index for assistive technology: "Types". */
  index: string;
  /** Names the sort button: "Sort". */
  sort: string;
  /** Names the view choice: "View". */
  view: string;
  list: string;
  grouped: string;
};

export type TypeIndexProps = {
  labels: TypeIndexLabels;
  /** How many types the list has: "284 types". */
  count?: ReactNode;
  /** A line over the head that says what a filter narrowed the list to: "9 types with unused fields". */
  summary?: ReactNode;
  /** The order of the rows. The host does the sorting. */
  sort?: {
    value: string;
    onValueChange: (value: string) => void;
    options: readonly { value: string; label: string }[];
  };
  /** `grouped` draws `groups`, `list` draws `items`. */
  view?: TypeIndexView;
  onViewChange?: (view: TypeIndexView) => void;
  /** Every type in one list. */
  items: readonly TypeIndexEntry[];
  /** The types by kind, for the `grouped` view. */
  groups?: readonly TypeIndexGroup[];
  /** The ids of the closed groups. They leave the list and stay in view under it. */
  collapsed?: readonly string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  /** Draws placeholder rows while the types load. */
  loading?: boolean;
  /** The list couldn't be read. It takes the place of the head and the rows. */
  error?: {
    title: ReactNode;
    description: ReactNode;
    action?: { label: string; onClick: () => void };
  };
};

function TypeIndexItem({
  name,
  kind,
  value,
  share,
  current,
  href,
  render,
  onClick,
}: TypeIndexEntry): ReactElement {
  const link = useRender({
    defaultTagName: 'a',
    render,
    props: {
      href,
      onClick,
      className: styles.row,
      'aria-current': current ? ('page' as const) : undefined,
      children: (
        <>
          <span className={styles.top}>
            <span className={styles.name}>{name}</span>
            <span className={styles.kind}>{kind}</span>
            <span className={styles.spacer} />
            {value === undefined ? null : <span className={styles.value}>{value}</span>}
          </span>
          {share === undefined ? null : (
            <span className={`${barStyles.track} ${styles.bar}`} aria-hidden>
              <span
                className={barStyles.fill}
                style={{ width: `${Math.min(1, Math.max(0, share)) * 100}%` }}
              />
            </span>
          )}
        </>
      ),
    },
  });
  return <li>{link}</li>;
}

type GroupHeadProps = Pick<TypeIndexGroup, 'label' | 'count'> & {
  open: boolean;
  onToggle: () => void;
};

function TypeIndexGroupHead({ label, count, open, onToggle }: GroupHeadProps): ReactElement {
  return (
    <button type="button" className={styles.groupHead} aria-expanded={open} onClick={onToggle}>
      <span className={styles.caret}>
        <Icon name={open ? 'caret-down' : 'caret-right'} size={12} />
      </span>
      <span className={styles.groupLabel}>{label}</span>
      <Count>{count}</Count>
    </button>
  );
}

function TypeIndexRows({ items }: { items: readonly TypeIndexEntry[] }): ReactElement {
  return (
    <ul className={styles.list}>
      {items.map(item => (
        <TypeIndexItem key={item.name} {...item} />
      ))}
    </ul>
  );
}

const skeletonWidths = ['45%', '30%', '60%', '38%', '52%', '34%'];

function TypeIndexSkeletonRow({ width }: { width: string }): ReactElement {
  return (
    <div className={styles.skeletonRow}>
      <span className={`${skeletonStyles.bar} ${styles.skeletonName}`} style={{ width }} />
      <span className={`${skeletonStyles.bar} ${styles.skeletonBar}`} />
    </div>
  );
}

/**
 * Figma's TypeIndex: the schema's types in the rail of the Schema pages, most used first, as one
 * list or grouped by kind. Each row is a link to its type.
 */
export function TypeIndex({
  labels,
  count,
  summary,
  sort,
  view = 'list',
  onViewChange,
  items,
  groups = [],
  collapsed = [],
  onCollapsedChange,
  loading = false,
  error,
}: TypeIndexProps): ReactElement {
  if (error) {
    return (
      <nav className={styles.root} aria-label={labels.index}>
        <MenuEmptyState icon="warning" title={error.title} action={error.action}>
          {error.description}
        </MenuEmptyState>
      </nav>
    );
  }

  const toggle = (id: string) =>
    onCollapsedChange?.(
      collapsed.includes(id) ? collapsed.filter(other => other !== id) : [...collapsed, id],
    );
  const grouped = view === 'grouped';
  const open = groups.filter(group => !collapsed.includes(group.id));
  const closed = groups.filter(group => collapsed.includes(group.id));
  const sortLabel = sort?.options.find(option => option.value === sort.value)?.label;

  return (
    <nav className={styles.root} aria-label={labels.index} aria-busy={loading || undefined}>
      {summary ? <p className={styles.summary}>{summary}</p> : null}
      <div className={styles.head}>
        <div className={styles.countAndSort}>
          {count === undefined ? null : <span className={styles.count}>{count}</span>}
          {sort ? (
            <Menu
              trigger={
                <button type="button" className={styles.sort} aria-label={labels.sort}>
                  {sortLabel}
                  <Icon name="caret-down" size={16} />
                </button>
              }
              items={[
                {
                  type: 'radio',
                  value: sort.value,
                  onValueChange: value => sort.onValueChange(value),
                  options: sort.options,
                },
              ]}
            />
          ) : null}
        </div>
        <SegmentedControl
          size="sm"
          aria-label={labels.view}
          value={view}
          onValueChange={value => onViewChange?.(value as TypeIndexView)}
          options={[
            { value: 'list', label: labels.list, icon: 'list', iconOnly: true },
            { value: 'grouped', label: labels.grouped, icon: 'tree-view', iconOnly: true },
          ]}
        />
      </div>
      {loading ? (
        <div aria-hidden>
          {skeletonWidths.map(width => (
            <TypeIndexSkeletonRow key={width} width={width} />
          ))}
        </div>
      ) : grouped ? (
        <>
          {open.map(group => (
            <section key={group.id} aria-label={group.label}>
              <TypeIndexGroupHead
                label={group.label}
                count={group.count}
                open
                onToggle={() => toggle(group.id)}
              />
              <TypeIndexRows items={group.items} />
            </section>
          ))}
          {closed.length > 0 ? (
            <div className={styles.pinned}>
              {closed.map(group => (
                <TypeIndexGroupHead
                  key={group.id}
                  label={group.label}
                  count={group.count}
                  open={false}
                  onToggle={() => toggle(group.id)}
                />
              ))}
            </div>
          ) : null}
        </>
      ) : (
        <TypeIndexRows items={items} />
      )}
    </nav>
  );
}
