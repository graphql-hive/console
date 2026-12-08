import { useId, type ReactElement, type ReactNode } from 'react';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Button } from '../../primitives/button/button';
import { ActionLink, type LinkAction } from '../../primitives/link/link';
import { Tag } from '../../primitives/tag/tag';
import { explainerStyles } from './explainer.css';

export type ExplainerProps = {
  /** `neutral` answers "what is this?"; `new` introduces something that was just added. */
  tone?: 'neutral' | 'new';
  icon?: IconName;
  title: string;
  /** A tag beside the title, such as New. */
  tag?: string;
  /** A sentence or two. */
  children: ReactNode;
  /** A link under the body, external unless it is a router link. */
  link?: LinkAction;
  /** Shows the dismiss controls. `label` is the wording of both. The app remembers the dismissal. */
  dismiss?: { label: string; onClick: () => void };
};

/** An explanation of a concept the reader may not know yet, set in the content it is about. */
export function Explainer({
  tone = 'neutral',
  icon = 'info',
  title,
  tag,
  children,
  link,
  dismiss,
}: ExplainerProps): ReactElement {
  const id = useId();
  return (
    <aside className={explainerStyles.explainer[tone]} aria-labelledby={id}>
      <span className={explainerStyles.tile[tone]}>
        <Icon name={icon} size={16} />
      </span>
      <div className={explainerStyles.content}>
        <div className={explainerStyles.titleRow}>
          <h2 id={id} className={explainerStyles.title}>
            {title}
          </h2>
          {tag ? <Tag tone="accent">{tag}</Tag> : null}
        </div>
        <div className={explainerStyles.body}>{children}</div>
        {link || dismiss ? (
          <div className={explainerStyles.actions}>
            {link ? (
              <ActionLink kind={link.render ? 'internal' : 'external'} action={link} />
            ) : null}
            {dismiss ? (
              <button type="button" className={explainerStyles.dismiss} onClick={dismiss.onClick}>
                {dismiss.label}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {dismiss ? (
        <span className={explainerStyles.close}>
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon="x"
            label={dismiss.label}
            onClick={dismiss.onClick}
          />
        </span>
      ) : null}
    </aside>
  );
}
