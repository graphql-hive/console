import { MouseEvent, useCallback, useEffect, useMemo, useRef, useState, WheelEvent } from 'react';
import { LucideProps, MaximizeIcon, ZoomInIcon, ZoomOutIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import dagre from '@dagrejs/dagre';

export interface FlowNode {
  id: string;
  title: string;
  next?: string[];
  icon?: (props: LucideProps) => React.ReactNode;
  content?: (props: { node: FlowNode }) => React.ReactNode;
  headerSuffix?: (props: { node: FlowNode }) => React.ReactNode;
  children?: FlowNode[];
  maxWidth?: number;
  className?: string;
  onClick?: () => void;
}

export interface FlowGraphInternal extends FlowNode {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Point = {
  x: number;
  y: number;
};

/**
 * An edge as horizontal runs and vertical turns. It leaves the source's right side, crosses
 * each column it skips at the free slot dagre kept for it (`via`), and turns only in the
 * gaps between columns, so it never cuts through a node.
 */
export function routeEdge(
  from: FlowGraphInternal,
  to: FlowGraphInternal,
  via: Point[],
  halfWidth: (x: number) => number,
): Point[] {
  const points: Point[] = [{ x: from.x + from.width / 2, y: from.y }];
  let x = from.x;
  let y = from.y;
  for (const next of [...via, { x: to.x, y: to.y }]) {
    const gap = (x + halfWidth(x) + next.x - halfWidth(next.x)) / 2;
    points.push({ x: gap, y }, { x: gap, y: next.y });
    x = next.x;
    y = next.y;
  }
  points.push({ x: to.x - to.width / 2, y: to.y });
  return points;
}

/** A polyline with rounded corners */
export function roundedPath(points: Point[], radius = 12): string {
  // drop corners that don't turn (same point, or a straight line through them)
  const pts = points.filter((p, i) => {
    const prev = points[i - 1];
    const next = points[i + 1];
    if (!prev || !next) return true;
    if (p.x === prev.x && p.y === prev.y) return false;
    return !((prev.x === p.x && p.x === next.x) || (prev.y === p.y && p.y === next.y));
  });

  const parts = [`M ${pts[0].x} ${pts[0].y}`];
  for (let i = 1; i < pts.length - 1; i++) {
    const [prev, p, next] = [pts[i - 1], pts[i], pts[i + 1]];
    const lenIn = Math.hypot(p.x - prev.x, p.y - prev.y);
    const lenOut = Math.hypot(next.x - p.x, next.y - p.y);
    const r = Math.min(radius, lenIn / 2, lenOut / 2);
    const a = { x: p.x - ((p.x - prev.x) / lenIn) * r, y: p.y - ((p.y - prev.y) / lenIn) * r };
    const b = { x: p.x + ((next.x - p.x) / lenOut) * r, y: p.y + ((next.y - p.y) / lenOut) * r };
    parts.push(`L ${a.x} ${a.y}`, `Q ${p.x} ${p.y} ${b.x} ${b.y}`);
  }
  const last = pts[pts.length - 1];
  parts.push(`L ${last.x} ${last.y}`);
  return parts.join(' ');
}

const MIN_SCALE = 0.2;
const MAX_SCALE = 3;
const ZOOM_STEP = 0.02;

export const Flow = (props: {
  nodes: FlowNode[];
  margin?: number;
  gapX?: number;
  gapY?: number;
  onGraphLayout?: (graph: dagre.graphlib.Graph) => void;
  disableBackground?: boolean;
  disableGestures?: boolean;
  className?: string;
  containerClassName?: string;
  isChild?: boolean;
  /** A node to keep marked, e.g. the one whose details are open */
  selected?: string | null;
}) => {
  const [isCanvasActive, setIsCanvasActive] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef<Point | null>(null);
  // Fit new nodes on their own, again as their sizes settle, until the user pans or zooms
  const autoFit = useRef(true);
  const [view, setView] = useState<{ x: number; y: number; scale: number }>({
    x: 0,
    y: 0,
    scale: 1,
  });
  const [nodeSizes, setNodeSizes] = useState<Record<string, { width: number; height: number }>>({});
  const [hovered, setHovered] = useState<string | null>(null);

  // The hovered node with everything it needs (walk `next` backwards) and everything
  // that needs it (walk `next` forwards)
  const [lit, down] = useMemo(() => {
    if (!hovered) return [null, null];
    const walk = (step: (id: string) => string[]) => {
      const seen = new Set([hovered]);
      const queue = [hovered];
      while (queue.length) {
        for (const id of step(queue.pop()!)) {
          if (seen.has(id)) continue;
          seen.add(id);
          queue.push(id);
        }
      }
      return seen;
    };
    const byId = new Map(props.nodes.map(n => [n.id, n]));
    return [
      walk(id => props.nodes.filter(n => n.next?.includes(id)).map(n => n.id)),
      walk(id => byId.get(id)?.next ?? []),
    ];
  }, [hovered, props.nodes]);
  const [nodes, edges, graphSize, layoutGraph] = useMemo(() => {
    if (Object.keys(nodeSizes).length === 0) {
      return [
        props.nodes.map(node => ({ ...node, x: 0, y: 0, width: 0, height: 0, isCluster: false })),
        [],
        { width: 0, height: 0 },
        null,
      ];
    }

    const result = new dagre.graphlib.Graph({
      compound: true,
    })
      .setGraph({
        rankdir: 'LR',
        align: 'UL',
        ranksep: props.gapX ?? 48,
        nodesep: props.gapY ?? 48,
        marginx: props.margin ?? 32,
        marginy: props.margin ?? 64,
        graph: 'tight-tree',
      })
      .setDefaultEdgeLabel(() => ({}));

    for (const node of props.nodes) {
      result.setNode(node.id, {
        width: nodeSizes[node.id]?.width,
        height: nodeSizes[node.id]?.height,
      });
    }

    for (const node of props.nodes) {
      if (node.next) {
        for (const next of node.next) {
          result.setEdge(node.id, next);
        }
      }
    }

    dagre.layout(result);

    const graph = result.graph();

    return [
      props.nodes.map(node => {
        const graphNode = result.node(node.id);

        return {
          ...node,
          x: graphNode?.x ?? 0,
          y: graphNode?.y ?? 0,
          width: graphNode?.width ?? 0,
          height: graphNode?.height ?? 0,
        };
      }),
      result.edges().map(edge => {
        return {
          from: edge.v,
          to: edge.w,
          points: (result.edge(edge)?.points ?? []) as Point[],
        };
      }),
      { width: graph.width, height: graph.height },
      result,
    ];
  }, [nodeSizes, props.nodes, props.margin, props.gapX]);

  // Each column of nodes, by its center x: half the width of its widest node
  const columns = useMemo(() => {
    const columns = new Map<number, number>();
    for (const node of nodes) {
      const x = Math.round(node.x);
      columns.set(x, Math.max(columns.get(x) ?? 0, node.width / 2));
    }
    return columns;
  }, [nodes]);

  const onGraphLayoutRef = useRef(props.onGraphLayout);
  onGraphLayoutRef.current = props.onGraphLayout;

  // Reported after commit, never during render: the parent sizes its nodes from
  // this, and setting state mid-render warns and can tear.
  useEffect(() => {
    if (layoutGraph) {
      onGraphLayoutRef.current?.(layoutGraph);
    }
  }, [layoutGraph]);

  const handleWheel = useCallback(
    (event: WheelEvent<HTMLDivElement>) => {
      if (props.disableGestures) {
        return;
      }

      autoFit.current = false;
      if (event.ctrlKey || event.metaKey) {
        const bounds = event.currentTarget.getBoundingClientRect();
        const pointerX = event.clientX - bounds.left;
        const pointerY = event.clientY - bounds.top;

        setView(prev => {
          const zoomFactor = Math.exp(-event.deltaY * ZOOM_STEP);
          const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev.scale * zoomFactor));
          const ratio = scale / prev.scale;
          const x = pointerX - (pointerX - prev.x) * ratio;
          const y = pointerY - (pointerY - prev.y) * ratio;

          return { x, y, scale };
        });

        return;
      }
    },
    [props.disableGestures],
  );

  const stopPanning = useCallback(() => {
    setIsPanning(false);
    panStartRef.current = null;
  }, []);

  const handleMouseDown = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!containerRef.current) {
        return;
      }

      if (!event.nativeEvent.composedPath().includes(containerRef.current)) {
        return;
      }

      if (props.disableGestures) {
        return;
      }

      event.preventDefault();
      setIsPanning(true);
      panStartRef.current = { x: event.clientX, y: event.clientY };

      function handleMouseUp() {
        stopPanning();
        setIsCanvasActive(false);
      }

      document.addEventListener('mouseup', handleMouseUp);

      return () => {
        document.removeEventListener('mouseup', handleMouseUp);
      };
    },
    [props.disableGestures],
  );

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (props.disableGestures || !isPanning || !panStartRef.current) {
        return;
      }

      autoFit.current = false;
      const deltaX = event.clientX - panStartRef.current.x;
      const deltaY = event.clientY - panStartRef.current.y;
      panStartRef.current = { x: event.clientX, y: event.clientY };

      setView(prev => ({
        ...prev,
        x: prev.x + deltaX,
        y: prev.y + deltaY,
      }));
    },
    [isPanning, props.disableGestures],
  );

  const fitInView = useCallback(
    (maxScale = MAX_SCALE) => {
      const { width, height } = graphSize;
      const container = containerRef.current;

      if (!container) {
        return;
      }

      const { width: containerWidth, height: containerHeight } = container.getBoundingClientRect();

      const scale = Math.min(
        maxScale,
        Math.max(MIN_SCALE, Math.min(containerWidth / width, containerHeight / height)),
      );

      setView(prev => ({
        ...prev,
        scale,
        x: containerWidth / 2 - (width * scale) / 2,
        y: containerHeight / 2 - (height * scale) / 2,
      }));
    },
    [graphSize],
  );

  useEffect(() => {
    autoFit.current = true;
  }, [props.nodes]);
  useEffect(() => {
    if (props.isChild || !layoutGraph || !autoFit.current) return;
    fitInView(1);
  }, [layoutGraph, props.isChild, fitInView]);
  // and when the canvas changes size, e.g. a side panel opens
  useEffect(() => {
    const container = containerRef.current;
    if (props.isChild || !container) return;
    const observer = new ResizeObserver(() => autoFit.current && fitInView(1));
    observer.observe(container);
    return () => observer.disconnect();
  }, [props.isChild, fitInView]);

  useEffect(() => {
    if (props.disableGestures || !containerRef.current) {
      return;
    }

    const element = containerRef.current;

    const preventNativeGesture = (event: Event) => {
      event.preventDefault();
    };

    element.addEventListener('gesturestart', preventNativeGesture, { passive: false });
    element.addEventListener('gesturechange', preventNativeGesture, { passive: false });
    element.addEventListener('gestureend', preventNativeGesture, { passive: false });
    element.addEventListener('wheel', preventNativeGesture, { passive: false });

    return () => {
      element.removeEventListener('gesturestart', preventNativeGesture);
      element.removeEventListener('gesturechange', preventNativeGesture);
      element.removeEventListener('gestureend', preventNativeGesture);
      element.removeEventListener('wheel', preventNativeGesture);
    };
  }, [props.disableGestures]);

  useEffect(() => {
    if (props.disableGestures) {
      return;
    }

    const preventBrowserZoomHotkeys = (event: KeyboardEvent) => {
      if (!isCanvasActive || (!event.metaKey && !event.ctrlKey)) {
        return;
      }

      if (['+', '-', '=', '0'].includes(event.key)) {
        event.preventDefault();
      }
    };

    window.addEventListener('keydown', preventBrowserZoomHotkeys);

    return () => {
      window.removeEventListener('keydown', preventBrowserZoomHotkeys);
    };
  }, [isCanvasActive, props.disableGestures]);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative h-full w-full touch-none bg-background',
        {
          'cursor-grab': !props.disableGestures && !isPanning,
          'cursor-grabbing': !props.disableGestures && isPanning,
        },
        props.containerClassName,
      )}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        stopPanning();
        setIsCanvasActive(false);
      }}
      onMouseEnter={() => setIsCanvasActive(true)}
    >
      {!props.disableBackground && (
        <div className="absolute inset-0 h-full w-full bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] bg-size-[16px_16px] opacity-50" />
      )}
      <div
        className={cn('relative', props.className)}
        style={{
          width: graphSize.width,
          height: graphSize.height,
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          transformOrigin: '0 0',
        }}
      >
        {nodes.map(node => {
          const hasFollowers = !!node.next?.length;
          const hasPrevious = nodes.some(n => n.next?.includes(node.id));
          const content = node.content ? node.content({ node }) : null;
          const hasContent = !!content;
          const hasChildren = !!node.children?.length;

          return (
            <div
              key={node.id}
              ref={ref => {
                if (ref && !nodeSizes[node.id]) {
                  setNodeSizes(prev => ({
                    ...prev,
                    [node.id]: { width: ref.clientWidth, height: ref.clientHeight },
                  }));
                }
              }}
              onClick={node.onClick}
              onMouseEnter={() => setHovered(node.id)}
              onMouseLeave={() => setHovered(h => (h === node.id ? null : h))}
              className={cn(
                'absolute flex grid min-w-72 grid-cols-1 grid-rows-1 justify-start gap-2 rounded-lg border bg-card p-2 text-sm shadow-sm transition-[opacity,border-color]',
                {
                  'w-72': !hasChildren,
                  'grid-rows-[auto_1fr]': hasContent || hasChildren,
                  'grid-rows-[auto_auto_1fr]': hasContent && hasChildren,
                  'rounded-xl border-dashed bg-transparent shadow-none': hasChildren,
                  'cursor-pointer': !!node.onClick,
                  'border-primary': lit?.has(node.id) || props.selected === node.id,
                  'border-primary/40': down?.has(node.id) && node.id !== hovered,
                  'opacity-40': lit && !lit.has(node.id) && !down?.has(node.id),
                },
                node.className,
              )}
              style={{
                left: node.x - node.width / 2,
                top: node.y - node.height / 2,
                minWidth: Math.min(Math.max(node.width, 256), node.maxWidth ?? Infinity),
                minHeight: node.height,
                maxWidth: node.maxWidth,
              }}
            >
              <div className="flex w-full items-center gap-2">
                {node.icon ? node.icon({ className: 'size-4 text-secondary-foreground' }) : null}
                <span className="font-medium">{node.title}</span>
                <div className="ml-auto">
                  {node.headerSuffix ? node.headerSuffix({ node }) : null}
                </div>
              </div>
              <div className="w-full rounded-sm bg-secondary p-2 empty:hidden">
                {node.content ? node.content({ node }) : null}
              </div>
              {!!node.children?.length && (
                <div className="size-full rounded-sm">
                  <Flow
                    nodes={node.children}
                    margin={0}
                    gapX={24}
                    gapY={16}
                    onGraphLayout={graph => {
                      const { width, height } = graph.graph();
                      const size = { width: width + 20, height: node.height + height + 4 };

                      setNodeSizes(prev => {
                        const previous = prev[node.id];

                        // Bail out when nothing moved, otherwise this feeds the
                        // layout memo that produced it and loops forever.
                        if (previous?.width === size.width && previous?.height === size.height) {
                          return prev;
                        }

                        return { ...prev, [node.id]: size };
                      });
                    }}
                    disableBackground
                    disableGestures
                    className="bg-transparent"
                    isChild
                  />
                </div>
              )}
              {hasFollowers && (
                <div className="absolute top-1/2 left-full size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-border bg-background transition-all" />
              )}
              {hasPrevious && (
                <div className="absolute top-1/2 left-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-border bg-background transition-all" />
              )}
            </div>
          );
        })}
        <svg
          className="pointer-events-none absolute top-0 left-0 -z-10"
          style={{ width: graphSize.width, height: graphSize.height }}
        >
          {edges
            .filter(Boolean)
            // lit edges last, so they draw on top
            .sort((a, b) => Number(!!lit?.has(a.to)) - Number(!!lit?.has(b.to)))
            .map(edge => {
              const fromNode = nodes.find(node => node.id === edge.from);
              const toNode = nodes.find(node => node.id === edge.to);

              if (!fromNode || !toNode) {
                return null;
              }

              // both ends lit means the edge is on a path to the hovered node
              const isLit = lit?.has(edge.from) && lit.has(edge.to);
              const isDown = down?.has(edge.from) && down.has(edge.to);

              return (
                <path
                  key={edge.from + edge.to}
                  className={cn(
                    'transition-color fill-none stroke-border stroke-2',
                    // only the path to the hovered node moves
                    isLit &&
                      'animate-dash animate-[dash_500ms_linear_infinite] stroke-primary [stroke-dasharray:12_8]',
                    isDown && 'stroke-primary/40',
                    lit && !isLit && !isDown && 'opacity-40',
                  )}
                  d={roundedPath(
                    routeEdge(
                      fromNode,
                      toNode,
                      // dagre's bends that sit in a column of nodes are the slots it kept free
                      edge.points.filter(
                        p => columns.has(Math.round(p.x)) && p.x > fromNode.x && p.x < toNode.x,
                      ),
                      x => columns.get(Math.round(x)) ?? 0,
                    ),
                    4,
                  )}
                />
              );
            })}
        </svg>
      </div>
      {!props.isChild && (
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
          <div className="grid w-96 grid-cols-[1fr_auto_auto] items-center gap-2 rounded-lg border bg-card p-2 shadow-sm">
            <div className="flex flex-1 items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setView(prev => ({ ...prev, scale: prev.scale - ZOOM_STEP }))}
                  >
                    <ZoomOutIcon className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom out</TooltipContent>
              </Tooltip>
              <Slider
                value={[view.scale]}
                onValueChange={value => setView(prev => ({ ...prev, scale: value[0] }))}
                min={MIN_SCALE}
                max={MAX_SCALE}
                step={ZOOM_STEP}
              />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setView(prev => ({ ...prev, scale: prev.scale + ZOOM_STEP }))}
                  >
                    <ZoomInIcon className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom in</TooltipContent>
              </Tooltip>
            </div>
            <Separator orientation="vertical" className="h-6!" />
            <Button variant="ghost" size="sm" onClick={() => fitInView()}>
              <MaximizeIcon className="size-4" />
              Fit in view
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
