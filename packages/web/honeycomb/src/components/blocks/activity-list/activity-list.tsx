import type { ReactElement, ReactNode } from 'react';
import { Icon, type IconName } from '../../foundations/icon/icon';
import type { RowLink } from '../../primitives/link/row-link';
import { RowTitle } from '../../primitives/link/row-title';
import { listStyles } from '../../../styles/list.css';
import { activityListStyles } from './activity-list.css';

/** With `href`, the whole row is the link's click target. */
export type ActivityListEntry = RowLink & {
  /** The kind of event: a publish, a check, an alert. */
  icon: IconName;
  /** What happened: "Schema check found 2 breaking changes". */
  title: string;
  /** Where, who and when: "storefront-api / production · Mira · 13:55". */
  meta?: ReactNode;
};

export type ActivityListProps = {
  /** The events, newest first. */
  items: readonly ActivityListEntry[];
};

function ActivityListItem({ icon, title, meta, href, render }: ActivityListEntry): ReactElement {
  return (
    <li className={activityListStyles.row}>
      <span className={activityListStyles.tile}>
        <Icon name={icon} size={14} />
      </span>
      <span className={activityListStyles.text}>
        <RowTitle variant="bodyDense" href={href} render={render}>
          {title}
        </RowTitle>
        {meta ? <span className={activityListStyles.meta}>{meta}</span> : null}
      </span>
    </li>
  );
}

/** The latest events in an organization, a project or a target, each going to what happened. */
export function ActivityList({ items }: ActivityListProps): ReactElement {
  return (
    <ul className={`${listStyles.list} ${activityListStyles.list}`}>
      {items.map((item, index) => (
        <ActivityListItem key={index} {...item} />
      ))}
    </ul>
  );
}
