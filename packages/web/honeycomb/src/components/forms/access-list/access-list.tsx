import type { ReactElement, ReactNode } from 'react';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { AccessFinder, type AccessFinderProps } from '../access-finder/access-finder';
import { accessListStyles as styles } from './access-list.css';

export type AccessGrant = {
  id: string;
  /** Where the role applies: "storefront-api › production". */
  path: string;
  /** What of it: "users, products", "All subgraphs", "All targets". */
  scope: ReactNode;
};

export type AccessListLabels = {
  /** Names the list for assistive technology: "Access". */
  list: string;
  /** In place of the lines when there are none. */
  empty: ReactNode;
  /** The button that opens the finder: "Add access". */
  add: string;
  /** Names a line's pencil: `path => "Change storefront-api › production"`. */
  edit: (path: string) => string;
  /** Names a line's x: `path => "Remove storefront-api › production"`. */
  remove: (path: string) => string;
};

export type AccessListProps = {
  /** One line per project, target or set of subgraphs the role applies to. */
  items: readonly AccessGrant[];
  /** A line's pencil was chosen. The host opens the finder on that line. */
  onEdit?: (id: string) => void;
  onRemove?: (id: string) => void;
  /** What Add access opens. The host holds its step, ticks and search. Without it the list is read only. */
  finder?: Omit<AccessFinderProps, 'trigger'>;
  labels: AccessListLabels;
};

type ItemProps = Pick<AccessListProps, 'onEdit' | 'onRemove' | 'labels'> & { grant: AccessGrant };

function AccessListItem({ grant, onEdit, onRemove, labels }: ItemProps): ReactElement {
  return (
    <li className={styles.row}>
      <span className={styles.path}>{grant.path}</span>
      <span className={styles.scope}>{grant.scope}</span>
      <span className={styles.actions}>
        {onEdit ? (
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            icon="pencil-simple"
            label={labels.edit(grant.path)}
            onClick={() => onEdit(grant.id)}
          />
        ) : null}
        {onRemove ? (
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            icon="x"
            label={labels.remove(grant.path)}
            onClick={() => onRemove(grant.id)}
          />
        ) : null}
      </span>
    </li>
  );
}

/**
 * Where a role applies when it is not everywhere: a line per project, target or set of subgraphs,
 * and Add access, which opens the AccessFinder that makes a line.
 */
export function AccessList({
  items,
  onEdit,
  onRemove,
  finder,
  labels,
}: AccessListProps): ReactElement {
  return (
    <div className={styles.root}>
      {items.length > 0 ? (
        <ul className={styles.list} aria-label={labels.list}>
          {items.map(grant => (
            <AccessListItem
              key={grant.id}
              grant={grant}
              onEdit={onEdit}
              onRemove={onRemove}
              labels={labels}
            />
          ))}
        </ul>
      ) : (
        <p className={styles.message}>{labels.empty}</p>
      )}
      {finder ? (
        <div className={styles.footer}>
          <AccessFinder
            {...finder}
            trigger={
              <Button variant="soft" size="sm">
                {labels.add}
              </Button>
            }
          />
        </div>
      ) : null}
    </div>
  );
}
