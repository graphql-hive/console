import { cloneElement, useId, type ReactElement, type ReactNode } from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { space } from '@graphql-hive/design-tokens';
import { KeyCombo } from '../../primitives/kbd/kbd';
import { floatingStyles } from '../floating/floating.css';

export type TooltipProps = {
  /** What the tip says. Keep it to a few words; it is not reachable by touch. */
  content: ReactNode;
  /** A word or two over `content`, for a tip that explains a label in a sentence or two. */
  title?: ReactNode;
  /** The keys that do what the control does. The tip then stays on one line. */
  keys?: readonly string[];
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Milliseconds of hover before the tip opens. */
  delay?: number;
  /** Turns the tip off without unwrapping the control. */
  disabled?: boolean;
  /** Pass `true` to keep the tip up, for a note that stays beside the control. */
  open?: boolean;
  /** Pass `false` to keep the tip up when the control is clicked, for a tip that confirms the click. */
  closeOnClick?: boolean;
  /**
   * The tip says something the control's own name does not, such as why a button is disabled. Its
   * text is then also the control's description, so a screen reader reads it with the name.
   */
  describes?: boolean;
  /** The element the tip describes. It must take a ref and spread its props. */
  children: ReactElement<Record<string, unknown>>;
};

/** A short label that shows on hover and keyboard focus, with the control's shortcut when it has one. */
export function Tooltip({
  content,
  title,
  keys,
  side = 'top',
  delay,
  disabled = false,
  open,
  closeOnClick,
  describes = false,
  children,
}: TooltipProps): ReactElement {
  const id = useId();
  const described = describes && !disabled;
  const existing = children.props['aria-describedby'];
  const trigger = described
    ? cloneElement(children, {
        'aria-describedby': typeof existing === 'string' ? `${existing} ${id}` : id,
      })
    : children;

  const tip = (
    <BaseTooltip.Root disabled={disabled} open={open}>
      <BaseTooltip.Trigger render={trigger} delay={delay} closeOnClick={closeOnClick} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          side={side}
          sideOffset={space[1.5]}
          className={floatingStyles.positioner}
        >
          <BaseTooltip.Popup
            className={floatingStyles.floating({ kind: keys ? 'shortcut' : 'tip' })}
          >
            {title === undefined ? (
              content
            ) : (
              <>
                <span className={floatingStyles.tipTitle}>{title}</span>
                <span className={floatingStyles.tipBody}>{content}</span>
              </>
            )}
            {keys ? <KeyCombo keys={keys} /> : null}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );

  if (!described) {
    return tip;
  }
  return (
    <>
      {tip}
      {/* The popup is only in the page while it shows, so the description has its own copy. */}
      <span id={id} hidden>
        {title}
        {title === undefined ? null : ' '}
        {content}
      </span>
    </>
  );
}
