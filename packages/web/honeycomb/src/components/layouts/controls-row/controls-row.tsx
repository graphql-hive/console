import type { ReactElement, ReactNode } from 'react';
import { controlsRowStyles } from './controls-row.css';

export type ControlsRowProps = {
  /** Pickers and filter chips. */
  leading?: ReactNode;
  /** A view switcher, or a status line such as "Updated 2 min ago". */
  trailing?: ReactNode;
};

/** The row of page controls under the Page head. It goes in a page layout's `bar`. */
export function ControlsRow({ leading, trailing }: ControlsRowProps): ReactElement {
  return (
    <div className={controlsRowStyles.row}>
      {leading ? <div className={controlsRowStyles.leading}>{leading}</div> : null}
      {trailing ? <div className={controlsRowStyles.trailing}>{trailing}</div> : null}
    </div>
  );
}
