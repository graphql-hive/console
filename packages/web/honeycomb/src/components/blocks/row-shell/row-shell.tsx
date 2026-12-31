import type { ReactElement } from 'react';
import { Card } from '@graphql-hive/honeycomb-primitives';
import { revealScope } from '@graphql-hive/honeycomb-primitives/components/primitives/section-head/section-head.css';
import { BlockContent, type BlockContentProps } from '../block/block';
import { blockStyles } from '../block/block.css';
import { rowShellStyles } from './row-shell.css';

export type RowShellColumn = BlockContentProps & {
  /** `s` takes a quarter of the row and `m` a half. The sizes of a row add up to the whole row. */
  size: 's' | 'm';
};

export type RowShellProps = {
  /** Names the row for assistive technology. */
  label: string;
  /** The blocks, side by side: M S S, S S S S or M M. */
  columns: readonly RowShellColumn[];
};

function RowShellItem({ size, ...content }: RowShellColumn): ReactElement {
  return (
    <div
      className={`${blockStyles.content} ${revealScope} ${rowShellStyles.column} ${rowShellStyles.size[size]}`}
      aria-busy={content.loading || undefined}
    >
      <BlockContent {...content} labelRender={content.labelRender ?? <h3 />} />
    </div>
  );
}

/**
 * A row of blocks that belong together, on one raised surface with hairlines between them instead
 * of gaps. Ordinary blocks stay apart, each a Block.
 */
export function RowShell({ label, columns }: RowShellProps): ReactElement {
  return (
    <Card variant="panel" render={<section aria-label={label} />}>
      <div className={rowShellStyles.columns}>
        {columns.map(column => (
          <RowShellItem key={column.label} {...column} />
        ))}
      </div>
    </Card>
  );
}
