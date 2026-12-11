import { useEffect, useMemo, useState } from 'react';
import { Box, Boxes, ClockIcon, Layers2Icon, LucideProps, UnlinkIcon, XIcon } from 'lucide-react';
import { Flow, FlowNode } from '@/components/flow';
import { GraphQLIcon } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { neededBy } from './fetch-plan-model';
import { Fetch, type Links } from './fetch-plan-text';
import type { FetchPlan, FetchPlanDefer, FetchPlanFetch } from './schema';

/** The types a fetch's `_entities` calls ask for */
function entityTypes(fetch: FetchPlanFetch): string[] {
  const types = new Set<string>();
  for (const call of fetch.calls ?? []) {
    for (const match of call.representations.matchAll(/\.\.\.\s*on\s+(\w+)/g)) {
      types.add(match[1]);
    }
  }
  return [...types];
}

function Row(props: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-8 overflow-hidden font-mono text-xs">
      <span className="font-medium">{props.label}</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="cursor-auto overflow-hidden text-ellipsis whitespace-nowrap text-secondary-foreground">
            {props.value}
          </span>
        </TooltipTrigger>
        <TooltipContent className="font-mono whitespace-pre-wrap">{props.value}</TooltipContent>
      </Tooltip>
    </div>
  );
}

type FetchPlanNodeKind = 'Start' | FetchPlanFetch['kind'] | 'Subscription';

const fetchPlanNodeIcon = (kind: FetchPlanNodeKind, deferred: boolean) => {
  return (props: LucideProps) => {
    if (deferred) return <ClockIcon {...props} />;
    switch (kind) {
      case 'Start':
        return (
          <GraphQLIcon {...props} className={cn(props.className, 'size-6 min-w-6 text-pink-500')} />
        );
      case 'Root':
        return <Box {...props} />;
      case 'Subscription':
        return <UnlinkIcon {...props} />;
      case 'Path':
        return <Layers2Icon {...props} />;
      case 'Entities':
        return <Boxes {...props} />;
    }
  };
};

function fetchNode(
  fetch: FetchPlanFetch,
  defers: FetchPlanDefer[],
  select: (id: number) => void,
): FlowNode {
  const defer = defers.find(d => d.id === fetch.defer);
  const types = entityTypes(fetch);
  const kind: FetchPlanNodeKind =
    fetch.operationKind === 'subscription' ? 'Subscription' : fetch.kind;
  const hasContent = !!defer || types.length > 0 || fetch.variables.length > 0;

  return {
    id: `fetch-${fetch.id}`,
    title: `[${fetch.id}] ${fetch.subgraph}`,
    icon: fetchPlanNodeIcon(kind, !!defer),
    className: defer ? 'border-dashed' : undefined,
    onClick: () => select(fetch.id),
    headerSuffix: () => <Badge variant="secondary">{fetch.operationKind ?? fetch.kind}</Badge>,
    content: hasContent
      ? () => (
          <div className="flex flex-col gap-2">
            {defer && (
              <Badge variant="outline" className="w-fit font-mono">
                {defer.label ? `defer(label: "${defer.label}")` : 'defer'}
              </Badge>
            )}
            {types.length > 0 && <Row label="Entity" value={types.join(', ')} />}
            {fetch.variables.length > 0 && (
              <Row label="Variables" value={fetch.variables.map(v => `$${v}`).join(', ')} />
            )}
          </div>
        )
      : undefined,
  };
}

/** The fetch's card from the Text view, next to the graph */
function FetchPanel(props: {
  plan: FetchPlan;
  id: number;
  select: (id: number) => void;
  close: () => void;
}) {
  const fetch = props.plan.fetches.find(f => f.id === props.id);
  const dependents = useMemo(() => neededBy(props.plan), [props.plan]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && props.close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [props.close]);

  if (!fetch) return null;

  // links inside the panel move the panel to that fetch
  const links: Links = {
    hovered: null,
    related: new Set(),
    flashed: null,
    setHovered: () => {},
    jump: props.select,
    folded: false,
  };

  return (
    <aside className="w-[440px] shrink-0 overflow-auto border-l bg-background p-4 pt-14">
      <div className="mb-2 flex justify-end">
        <Button variant="ghost" size="sm" onClick={props.close} title="Close (Esc)">
          <XIcon className="size-4" />
        </Button>
      </div>
      <Fetch
        fetch={fetch}
        defers={props.plan.defers ?? []}
        plan={props.plan}
        dependents={dependents.get(fetch.id) ?? []}
        links={links}
        cardRef={() => {}}
      />
    </aside>
  );
}

/** Each fetch, with an edge from every fetch it waits for */
export function FetchPlanTree(props: { plan: FetchPlan }) {
  const [selected, setSelected] = useState<number | null>(null);

  const nodes = useMemo(() => {
    const defers = props.plan.defers ?? [];
    const start: FlowNode = {
      id: 'start',
      title: '',
      icon: fetchPlanNodeIcon('Start', false),
      maxWidth: 42,
      next: [],
    };
    const fetches = props.plan.fetches.map(fetch => fetchNode(fetch, defers, setSelected));
    for (const fetch of props.plan.fetches) {
      const id = `fetch-${fetch.id}`;
      if (!fetch.after.length) {
        start.next!.push(id);
      }
      for (const before of fetch.after) {
        const node = fetches.find(n => n.id === `fetch-${before}`);
        if (node) node.next = [...(node.next ?? []), id];
      }
    }
    return [start, ...fetches];
  }, [props.plan]);

  return (
    <div className="flex size-full">
      <div className="min-w-0 flex-1">
        <Flow nodes={nodes} selected={selected == null ? null : `fetch-${selected}`} />
      </div>
      {selected != null && (
        <FetchPanel
          plan={props.plan}
          id={selected}
          select={setSelected}
          close={() => setSelected(null)}
        />
      )}
    </div>
  );
}
