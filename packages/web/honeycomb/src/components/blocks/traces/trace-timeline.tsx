import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { Button, CodeLabel, Icon } from '@graphql-hive/honeycomb-primitives';
import { seriesColorStyles, type SeriesColor } from '../../data/chart/series-color.css';
import { tracesStyles as styles } from './traces.css';

/** A subgraph's series color, or `gateway` for the spans of the gateway itself. */
export type TraceSpanColor = SeriesColor | 'gateway';

export type TraceSpan = {
  id: string;
  /** The span's name: "subgraph.execute". */
  name: string;
  /** How deep it sits under the request's own span, which is 0. */
  depth: number;
  /** The subgraph it called, as a label after the name. */
  subgraph?: string;
  color: TraceSpanColor;
  /** When it started and how long it took, as shares of the trace, 0 to 1. */
  start: number;
  length: number;
  /** How long it took, as written: "1.42s". */
  duration: string;
  /** Something failed in it. */
  failed?: boolean;
  /** When it failed, as a share of the trace. */
  errorAt?: number;
  /** `open` and `closed` give it a caret. A span with nothing under it gets a dot. */
  children?: 'open' | 'closed';
  /** How many spans are hidden under it while it is closed. */
  hidden?: number;
};

export type TraceTimelineProps = {
  /** The spans to draw, top to bottom. The host leaves out what a closed span hides. */
  spans: readonly TraceSpan[];
  /** The times over the lanes, the first at the start and the last at the end. */
  ticks: readonly string[];
  /** The `id` of the selected span. */
  selected?: string;
  /** A span was pressed. Without it the spans can't be selected. */
  onSelect?: (id: string) => void;
  /** A span's caret was pressed. */
  onToggle?: (id: string) => void;
  /** What each color is: the gateway, then the subgraphs. */
  legend: readonly { label: string; color: TraceSpanColor }[];
  /** A line under the spans when some are hidden, with a way to show them. */
  more?: { text: ReactNode; action?: { label: string; onClick: () => void } };
  labels: {
    /** Names the list for assistive technology: "Spans". */
    spans: string;
    /** The column heads: "Span" and "Duration". */
    span: string;
    duration: string;
    /** Names a caret: "Show the spans under subgraph.execute". */
    open: (name: string) => string;
    close: (name: string) => string;
  };
};

const fill = (color: TraceSpanColor) =>
  color === 'gateway' ? styles.gateway : seriesColorStyles.background[color];

const share = (value: number) => `${Math.min(1, Math.max(0, value)) * 100}%`;

function TraceSpanItem({
  span,
  selected,
  onSelect,
  onToggle,
  labels,
}: {
  span: TraceSpan;
  selected: boolean;
  onSelect?: (id: string) => void;
  onToggle?: (id: string) => void;
  labels: TraceTimelineProps['labels'];
}): ReactElement {
  const bar: CSSProperties = { insetInlineStart: share(span.start), width: share(span.length) };
  return (
    <li
      className={styles.row}
      data-selected={selected ? '' : undefined}
      data-failed={span.failed && !selected ? '' : undefined}
    >
      <div className={styles.span}>
        {Array.from({ length: span.depth }, (_, level) => (
          <span key={level} className={styles.indent} />
        ))}
        {span.children ? (
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={span.children === 'open'}
            aria-label={(span.children === 'open' ? labels.close : labels.open)(span.name)}
            onClick={() => onToggle?.(span.id)}
          >
            <Icon name={span.children === 'open' ? 'caret-down' : 'caret-right'} size={12} />
          </button>
        ) : (
          <span className={styles.leaf} />
        )}
        {onSelect ? (
          <button
            type="button"
            className={styles.name}
            aria-current={selected ? 'true' : undefined}
            onClick={() => onSelect(span.id)}
          >
            {span.name}
          </button>
        ) : (
          <span className={styles.plainName}>{span.name}</span>
        )}
        {span.subgraph || span.hidden ? (
          <span className={styles.tags}>
            {span.subgraph ? <CodeLabel icon="package">{span.subgraph}</CodeLabel> : null}
            {span.hidden && span.children === 'closed' ? (
              <span className={styles.count}>{span.hidden}</span>
            ) : null}
          </span>
        ) : null}
      </div>
      <div className={styles.lane}>
        <span className={`${styles.bar} ${fill(span.color)}`} style={bar} />
        {span.errorAt === undefined ? null : (
          <span className={styles.errorAt} style={{ insetInlineStart: share(span.errorAt) }} />
        )}
      </div>
      <span className={styles.duration}>{span.duration}</span>
    </li>
  );
}

/**
 * Figma's TraceTimeline: every span of a trace as a row, indented under the span that started it,
 * with a bar for when it ran. Its rows are Figma's SpanRow. The host holds which spans are open
 * and which one is selected.
 */
export function TraceTimeline({
  spans,
  ticks,
  selected,
  onSelect,
  onToggle,
  legend,
  more,
  labels,
}: TraceTimelineProps): ReactElement {
  return (
    <div className={styles.timeline}>
      <div className={styles.header} aria-hidden>
        <span>{labels.span}</span>
        <span className={styles.ticks}>
          {ticks.map((tick, index) => (
            <span
              key={tick}
              className={styles.tick}
              style={{ insetInlineStart: share(index / Math.max(1, ticks.length - 1)) }}
            >
              {tick}
            </span>
          ))}
        </span>
        <span className={styles.durationHead}>{labels.duration}</span>
      </div>
      <ul className={styles.rows} aria-label={labels.spans}>
        {spans.map(span => (
          <TraceSpanItem
            key={span.id}
            span={span}
            selected={span.id === selected}
            onSelect={onSelect}
            onToggle={onToggle}
            labels={labels}
          />
        ))}
      </ul>
      {more ? (
        <div className={styles.more}>
          <span>{more.text}</span>
          {more.action ? (
            <Button variant="ghost" size="sm" onClick={more.action.onClick}>
              {more.action.label}
            </Button>
          ) : null}
        </div>
      ) : null}
      <ul className={styles.legend}>
        {legend.map(entry => (
          <li key={entry.label} className={styles.legendItem}>
            <span className={`${styles.swatch} ${fill(entry.color)}`} />
            {entry.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
