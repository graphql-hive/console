import { forwardRef } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Icon, type IconName } from '../icon/icon';
import { Tag } from '../tag/tag';
import * as styles from './context-button.css';

export type ContextButtonProps = Omit<BaseButton.Props, 'className' | 'style' | 'children'> & {
  /** The icon of the first name. */
  icon?: IconName;
  /** The project, or the organization when the place is one. */
  project: string;
  /** The target. Leave it out for a project or an organization. */
  target?: string;
  /** The graph of the target. Leave it out when the target has one graph. */
  graph?: string;
};

/** The place in the header: project, target and graph. It opens the Navigator. */
export const ContextButton = forwardRef<HTMLElement, ContextButtonProps>(function ContextButton(
  { icon = 'cube', project, target, graph, ...rest },
  ref,
) {
  return (
    <BaseButton ref={ref} {...rest} className={styles.button}>
      <span className={styles.leadIcon}>
        <Icon name={icon} size={14} />
      </span>
      <span className={styles.project}>{project}</span>
      {target ? (
        <>
          <span className={styles.separator} aria-hidden>
            ·
          </span>
          <span className={styles.targetIcon}>
            <Icon name="target" size={14} />
          </span>
          <span className={styles.target}>{target}</span>
          {graph ? <Tag tone="accent">{graph}</Tag> : null}
        </>
      ) : null}
      <span className={styles.leadIcon}>
        <Icon name="caret-up-down" size={14} />
      </span>
    </BaseButton>
  );
});
