import { memo } from 'react';
import { Count, Row } from '@graphql-hive/honeycomb-primitives';
import type { PlanFetch, PlanItem, PlanSection } from './plan';
import type { QueryPlanLabels } from './query-plan.labels';
import { queryPlanStyles as styles } from './query-plan.css';

// The fetches a connector into an item leads to, and the ones a connector out of it leaves from.
const edgeFetches = (item: PlanItem, end: 'first' | 'last'): string[] => {
  if (item.type === 'fetch') return [item.fetch.id];
  if (item.type === 'frame') {
    return item.sections.flatMap(section => (section.item ? edgeFetches(section.item, end) : []));
  }
  if (item.type === 'parallel') return item.items.flatMap(child => edgeFetches(child, end));
  const child = end === 'first' ? item.items[0] : item.items[item.items.length - 1];
  return child ? edgeFetches(child, end) : [];
};

export type Drawing = {
  selected?: string;
  found: ReadonlySet<string>;
  current?: string;
  onSelect: (id: string) => void;
  register: (id: string, element: HTMLElement | null) => void;
  labels: QueryPlanLabels;
};

const CardPath = ({ path }: { path: string }) => (
  <span className={styles.cardPath}>
    {/* The mark keeps the dots and @ in order inside a right-to-left box. */}
    {`‎${path}`}
  </span>
);

const QueryPlanFetchCard = ({ fetch, drawing }: { fetch: PlanFetch; drawing: Drawing }) => (
  <button
    type="button"
    ref={element => drawing.register(fetch.id, element)}
    className={styles.card}
    aria-pressed={drawing.selected === fetch.id}
    data-found={drawing.found.has(fetch.id) ? '' : undefined}
    data-current={drawing.current === fetch.id ? '' : undefined}
    onClick={() => drawing.onSelect(fetch.id)}
  >
    <Row gap={2} render={<span />}>
      <span className={styles.cardTitle}>{fetch.service}</span>
      {fetch.batch ? <Count>{fetch.paths.length}</Count> : null}
    </Row>
    {fetch.paths.length === 0 ? (
      <span className={styles.cardPath}>{drawing.labels.root}</span>
    ) : (
      fetch.paths.map(path => <CardPath key={path} path={path} />)
    )}
  </button>
);

export const QueryPlanItem = memo(function QueryPlanItem({
  item,
  drawing,
}: {
  item: PlanItem;
  drawing: Drawing;
}) {
  if (item.type === 'fetch') return <QueryPlanFetchCard fetch={item.fetch} drawing={drawing} />;

  if (item.type === 'sequence') {
    return (
      <div className={styles.sequence}>
        {item.items.map((child, index) => (
          // A plan never reorders, so the place of an item is its identity.
          <SequenceStep
            key={index}
            item={child}
            previous={item.items[index - 1]}
            drawing={drawing}
          />
        ))}
      </div>
    );
  }

  if (item.type === 'parallel') {
    return (
      <div className={styles.parallel}>
        <div className={styles.frameHead}>
          <span className={styles.overline}>{drawing.labels.parallel}</span>
          <Count>{item.items.length}</Count>
        </div>
        <Row gap={4} align="start">
          {item.items.map((child, index) => (
            <QueryPlanItem key={index} item={child} drawing={drawing} />
          ))}
        </Row>
      </div>
    );
  }

  return (
    <div className={styles.frame}>
      <div className={styles.frameHead}>
        <span className={styles.overline}>{item.label}</span>
        {item.detail ? <span className={styles.overlineDetail}>{item.detail}</span> : null}
      </div>
      {item.sections.map((section, index) => (
        <FrameSection key={index} section={section} drawing={drawing} />
      ))}
    </div>
  );
});

// One step of a sequence, with the arrow that leads to it from the step before.
function SequenceStep({
  item,
  previous,
  drawing,
}: {
  item: PlanItem;
  previous: PlanItem | undefined;
  drawing: Drawing;
}) {
  const onPath =
    previous !== undefined &&
    drawing.selected !== undefined &&
    (edgeFetches(previous, 'last').includes(drawing.selected) ||
      edgeFetches(item, 'first').includes(drawing.selected));
  return (
    <div className={styles.sequence}>
      {previous ? <div className={styles.arrow} data-on-path={onPath ? '' : undefined} /> : null}
      <QueryPlanItem item={item} drawing={drawing} />
    </div>
  );
}

function FrameSection({ section, drawing }: { section: PlanSection; drawing: Drawing }) {
  return (
    <div className={styles.section}>
      {section.label ? (
        <div className={styles.frameHead}>
          <span className={styles.overline}>{section.label}</span>
          {section.detail ? <span className={styles.overlineDetail}>{section.detail}</span> : null}
        </div>
      ) : null}
      {section.item ? <QueryPlanItem item={section.item} drawing={drawing} /> : null}
    </div>
  );
}
