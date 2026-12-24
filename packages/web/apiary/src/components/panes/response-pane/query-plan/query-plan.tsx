import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { Button, SearchField, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../../labels/use-labels';
import { useAppPick } from '../../../../state';
import { Editor } from '../../../bricks/editor/editor';
import { PaneHead } from '../../../bricks/pane/pane';
import { QueryPlanFetchDetail } from './fetch-detail';
import { fetchMatches, planFetches, planItem, type PlanNode } from './plan';
import { QueryPlanItem, type Drawing } from './plan-diagram';
import type { QueryPlanLabels } from './query-plan.labels';
import { queryPlanStyles as styles } from './query-plan.css';

type View = { x: number; y: number; scale: number };

const MIN_SCALE = 0.1;
const MAX_SCALE = 2;
const MARGIN = 24;

const clampScale = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

export type QueryPlanProps = {
  plan: PlanNode;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<QueryPlanLabels>;
};

/**
 * The query plan a gateway sent with the response, as a diagram or as the JSON it came in. The
 * diagram opens fitted to the pane and pans and zooms; picking a fetch shows what it does.
 */
export const QueryPlan = ({ plan, labels: own }: QueryPlanProps) => {
  const labels = useLabels('queryPlan', own);
  const { queryPlanFullScreen: fullScreen, setQueryPlanFullScreen: setFullScreen } = useAppPick(
    'queryPlanFullScreen',
    'setQueryPlanFullScreen',
  );

  const [mode, setMode] = useState<'diagram' | 'json'>('diagram');
  const [view, setView] = useState<View>({ x: MARGIN, y: MARGIN, scale: 1 });
  const [selected, setSelected] = useState<string>();
  const [term, setTerm] = useState('');
  const [step, setStep] = useState(0);

  const item = useMemo(() => planItem(plan, labels), [plan, labels]);
  const fetches = useMemo(() => planFetches(item), [item]);
  const json = useMemo(() => JSON.stringify(plan, null, 2), [plan]);
  const matches = useMemo(
    () => fetches.filter(fetch => fetchMatches(fetch, term)).map(fetch => fetch.id),
    [fetches, term],
  );
  const found = useMemo(() => new Set(matches), [matches]);
  const current = matches.length > 0 ? matches[step % matches.length] : undefined;

  const canvas = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const register = useCallback((id: string, element: HTMLElement | null) => {
    if (element) cards.current.set(id, element);
    else cards.current.delete(id);
  }, []);

  const fit = useCallback(() => {
    const outer = canvas.current;
    const inner = content.current;
    if (!outer || !inner || inner.offsetWidth === 0 || outer.clientWidth === 0) return;
    const scale = clampScale(
      Math.min(
        1,
        (outer.clientWidth - 2 * MARGIN) / inner.offsetWidth,
        (outer.clientHeight - 2 * MARGIN) / inner.offsetHeight,
      ),
    );
    setView({ scale, x: (outer.clientWidth - inner.offsetWidth * scale) / 2, y: MARGIN });
  }, []);

  // Fitted when a plan arrives and when the pane changes size with full screen.
  useLayoutEffect(fit, [fit, item, fullScreen, mode]);

  const zoomTo = useCallback((next: number, at?: { x: number; y: number }) => {
    setView(previous => {
      const outer = canvas.current;
      const scale = clampScale(next);
      const origin = at ?? {
        x: (outer?.clientWidth ?? 0) / 2,
        y: (outer?.clientHeight ?? 0) / 2,
      };
      const ratio = scale / previous.scale;
      return {
        scale,
        x: origin.x - (origin.x - previous.x) * ratio,
        y: origin.y - (origin.y - previous.y) * ratio,
      };
    });
  }, []);

  // Native, because React listens for wheel passively and the page would scroll or zoom too.
  useEffect(() => {
    const outer = canvas.current;
    if (!outer) return undefined;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const box = outer.getBoundingClientRect();
        setView(previous => {
          const scale = clampScale(previous.scale * (event.deltaY < 0 ? 1.1 : 1 / 1.1));
          const ratio = scale / previous.scale;
          const x = event.clientX - box.left;
          const y = event.clientY - box.top;
          return { scale, x: x - (x - previous.x) * ratio, y: y - (y - previous.y) * ratio };
        });
      } else {
        setView(previous => ({
          ...previous,
          x: previous.x - event.deltaX,
          y: previous.y - event.deltaY,
        }));
      }
    };
    outer.addEventListener('wheel', wheel, { passive: false });
    return () => outer.removeEventListener('wheel', wheel);
  }, [mode]);

  const drag = useRef<{ x: number; y: number } | null>(null);
  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest('button')) return;
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return;
    drag.current = { x: event.clientX, y: event.clientY };
    setView(previous => ({
      ...previous,
      x: previous.x + event.clientX - from.x,
      y: previous.y + event.clientY - from.y,
    }));
  };
  const pointerUp = () => {
    drag.current = null;
  };

  // Stepping through what Find matched brings each one to the middle.
  useEffect(() => {
    const outer = canvas.current;
    const inner = content.current;
    const card = current === undefined ? undefined : cards.current.get(current);
    if (!outer || !inner || !card) return;
    const cardBox = card.getBoundingClientRect();
    const innerBox = inner.getBoundingClientRect();
    setView(previous => {
      const left = (cardBox.left - innerBox.left + cardBox.width / 2) / previous.scale;
      const top = (cardBox.top - innerBox.top + cardBox.height / 2) / previous.scale;
      return {
        ...previous,
        x: outer.clientWidth / 2 - left * previous.scale,
        y: outer.clientHeight / 2 - top * previous.scale,
      };
    });
  }, [current]);

  const picked = fetches.find(fetch => fetch.id === selected);
  // The same object until a selection or a search changes it, so panning and zooming, which
  // render this component on every pointer move, leave the cards alone.
  const drawing: Drawing = useMemo(
    () => ({
      selected,
      found,
      current,
      onSelect: id => setSelected(previous => (previous === id ? undefined : id)),
      register,
      labels,
    }),
    [selected, found, current, register, labels],
  );

  return (
    <div className={styles.container}>
      <PaneHead kind="queryPlan">
        <SegmentedControl
          size="sm"
          aria-label={labels.viewLabel}
          value={mode}
          onValueChange={value => setMode(value as 'diagram' | 'json')}
          options={[
            { value: 'diagram', label: labels.diagram },
            { value: 'json', label: labels.json },
          ]}
        />
        {mode === 'diagram' && fullScreen ? (
          <div className={styles.find}>
            <SearchField
              variant="inset"
              label={labels.findLabel}
              clearLabel={labels.findClear}
              placeholder={labels.findPlaceholder}
              value={term}
              count={
                term.trim() === ''
                  ? undefined
                  : labels.findCount(
                      matches.length === 0 ? 0 : (step % matches.length) + 1,
                      matches.length,
                    )
              }
              onValueChange={value => {
                setTerm(value);
                setStep(0);
              }}
              onKeyDown={event => {
                if (event.key !== 'Enter' || matches.length === 0) return;
                setStep(
                  previous =>
                    (previous + (event.shiftKey ? matches.length - 1 : 1)) % matches.length,
                );
              }}
            />
          </div>
        ) : null}
        <div className={styles.count}>{labels.fetchCount(fetches.length)}</div>
      </PaneHead>
      {mode === 'json' ? (
        <div className={styles.json}>
          <Editor language="json5" value={json} readOnly label={labels.jsonLabel} />
        </div>
      ) : (
        <div className={styles.stage}>
          <div
            ref={canvas}
            className={styles.canvas}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerCancel={pointerUp}
          >
            <div
              ref={content}
              className={styles.content}
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
            >
              {item ? <QueryPlanItem item={item} drawing={drawing} /> : null}
            </div>
          </div>
          {picked ? (
            <QueryPlanFetchDetail
              fetch={picked}
              onClose={() => {
                // Back to the card the detail was opened from.
                cards.current.get(picked.id)?.focus();
                setSelected(undefined);
              }}
              labels={labels}
            />
          ) : null}
          <div className={styles.controls}>
            <Button
              iconOnly
              variant="ghost"
              size="sm"
              icon="minus"
              label={labels.zoomOut}
              onClick={() => zoomTo(view.scale - 0.1)}
            />
            <span className={styles.zoom}>{labels.zoom(Math.round(view.scale * 100))}</span>
            <Button
              iconOnly
              variant="ghost"
              size="sm"
              icon="plus"
              label={labels.zoomIn}
              onClick={() => zoomTo(view.scale + 0.1)}
            />
            <span className={styles.divider} />
            <Button
              iconOnly
              variant="ghost"
              size="sm"
              icon="corners-out"
              label={labels.fit}
              onClick={fit}
            />
            <Button
              iconOnly
              variant="ghost"
              size="sm"
              icon={fullScreen ? 'arrows-in' : 'arrows-out'}
              label={fullScreen ? labels.leaveFullScreen : labels.fullScreen}
              onClick={() => setFullScreen(!fullScreen)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
