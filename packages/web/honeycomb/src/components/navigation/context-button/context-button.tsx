import { forwardRef } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Tag } from '../../primitives/tag/tag';
import { contextButtonStyles } from './context-button.css';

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
    <BaseButton ref={ref} {...rest} className={contextButtonStyles.button}>
      <span className={contextButtonStyles.leadIcon}>
        <Icon name={icon} size={14} />
      </span>
      <span className={contextButtonStyles.project}>{project}</span>
      {target ? (
        <>
          <span className={contextButtonStyles.targetIcon}>
            <Icon name="caret-right" size={12} />
          </span>
          <span className={contextButtonStyles.targetIcon}>
            <Icon name="target" size={14} />
          </span>
          <span className={contextButtonStyles.target}>{target}</span>
          <span className={contextButtonStyles.targetIcon}>
            <Icon name="caret-right" size={12} />
          </span>
          {graph ? <Tag tone="accent">{graph}</Tag> : null}
        </>
      ) : null}
      <span className={contextButtonStyles.leadIcon}>
        <Icon name="caret-up-down" size={14} />
      </span>
    </BaseButton>
  );
});
