import type { ReactElement, ReactNode } from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { space } from '@graphql-hive/design-tokens';
import * as styles from '../floating/floating.css';

export type TooltipProps = {
  /** What the tip says. Keep it to a few words; it is not reachable by touch. */
  content: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Milliseconds of hover before the tip opens. */
  delay?: number;
  /** The element the tip describes. It must take a ref and spread its props. */
  children: ReactElement<Record<string, unknown>>;
};

/** A short label that shows on hover and keyboard focus. */
export function Tooltip({ content, side = 'top', delay, children }: TooltipProps): ReactElement {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} delay={delay} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={space[1.5]} className={styles.positioner}>
          <BaseTooltip.Popup className={styles.floating({ kind: 'tip' })}>
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
