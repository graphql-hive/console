import type { ReactElement, ReactNode } from 'react';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { controlsRowStyles } from './controls-row.css';

export type ControlsRowProps = {
  /** A SearchField, first and at its usual width. */
  search?: ReactNode;
  /** Pickers and filter chips. */
  leading?: ReactNode;
  /** A view switcher, or a status line such as "Updated 2 min ago". */
  trailing?: ReactNode;
};

/** The row of page controls under the Page head. It goes in a page layout's `bar`. */
export function ControlsRow({ search, leading, trailing }: ControlsRowProps): ReactElement {
  return (
    <div className={controlsRowStyles.row}>
      {search || leading ? (
        <Row gap={2} wrap>
          {search ? <div className={controlsRowStyles.search}>{search}</div> : null}
          {leading}
        </Row>
      ) : null}
      {trailing ? <div className={controlsRowStyles.trailing}>{trailing}</div> : null}
    </div>
  );
}
