import type { ReactElement } from 'react';
import { Row, Stack } from '@graphql-hive/honeycomb-primitives';
import { blockSkeletonStyles as styles } from './block-skeleton.css';

/** What the block will hold: rows of things, a chart, one number, or a list of shares. */
export type BlockSkeletonKind = 'rows' | 'chart' | 'stat' | 'list';

const rows = [
  ['title1', 'line1'],
  ['title2', 'line2'],
  ['title3', 'line3'],
] as const;

const items = ['item1', 'item2', 'item3', 'item4'] as const;
const gridlines = [0, 1, 2, 3, 4] as const;

function Stat(): ReactElement {
  return (
    <Stack gap={2.5} render={<div aria-hidden />}>
      <span className={styles.bar.label} />
      <span className={styles.bar.value} />
      <span className={styles.bar.note} />
      <span className={styles.bar.track} />
    </Stack>
  );
}

/** Quiet shapes in place of a block's content while it loads. `count` is how many stats a row holds. */
export function BlockSkeleton({
  kind,
  count = 1,
}: {
  kind: BlockSkeletonKind;
  count?: number;
}): ReactElement {
  if (kind === 'chart') {
    return (
      <div className={styles.chart} aria-hidden>
        <div className={styles.plot}>
          {gridlines.map(line => (
            <span key={line} className={styles.gridline[line]} />
          ))}
          <span className={styles.area} />
        </div>
        <div className={styles.axis}>
          {gridlines.map(tick => (
            <span key={tick} className={styles.bar.tick} />
          ))}
        </div>
      </div>
    );
  }
  if (kind === 'stat') {
    return count > 1 ? (
      <Row gap={6} align="stretch" render={<div aria-hidden />}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className={styles.statCell}>
            <Stat />
          </div>
        ))}
      </Row>
    ) : (
      <Stat />
    );
  }
  if (kind === 'list') {
    return (
      <Stack gap={3.5} render={<div aria-hidden />}>
        {items.map(item => (
          <Stack key={item} gap={1.5}>
            <span className={styles.bar[item]} />
            <span className={styles.bar.track} />
          </Stack>
        ))}
      </Stack>
    );
  }
  return (
    <div className={styles.rows} aria-hidden>
      {rows.map(([title, line]) => (
        <div key={title} className={styles.row}>
          <span className={styles.bar.icon} />
          <div className={styles.text}>
            <span className={styles.bar[title]} />
            <span className={styles.bar[line]} />
          </div>
          <span className={styles.bar.meta} />
        </div>
      ))}
    </div>
  );
}
