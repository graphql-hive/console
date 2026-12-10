import { useMemo } from 'react';
import { Box, Boxes, ClockIcon, Layers2Icon, LucideProps, UnlinkIcon } from 'lucide-react';
import { Flow, FlowNode } from '@/components/flow';
import { GraphQLIcon } from '@/components/icons';
import { Editor } from '@/components/laboratory/editor';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { renderFetch } from './render-fetch-plan';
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

function Row(props: { label: string; value: string; title?: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-8 overflow-hidden font-mono text-xs">
      <span className="font-medium">{props.label}</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="cursor-auto overflow-hidden text-ellipsis whitespace-nowrap text-secondary-foreground">
            {props.value}
          </span>
        </TooltipTrigger>
        <TooltipContent className="font-mono whitespace-pre-wrap">
          {props.title ?? props.value}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

function Details(props: { title: string; value: string }) {
  return (
    <div className="border-t border-dashed">
      <Dialog>
        <DialogTrigger asChild>
          <Button size="sm" variant="link" className="h-auto w-full pt-2 text-xs">
            Show details
          </Button>
        </DialogTrigger>
        <DialogContent
          className="h-full max-h-150 w-full max-w-2xl!"
          onMouseDown={e => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <DialogHeader>
            <DialogTitle>{props.title}</DialogTitle>
          </DialogHeader>
          <div className="h-full overflow-hidden rounded-sm border">
            <Editor value={props.value} language="graphql" />
          </div>
        </DialogContent>
      </Dialog>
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

function fetchNode(fetch: FetchPlanFetch, defers: FetchPlanDefer[]): FlowNode {
  const defer = defers.find(d => d.id === fetch.defer);
  const types = entityTypes(fetch);
  const merge = fetch.merge ? [fetch.merge] : (fetch.calls ?? []).flatMap(c => c.merge);
  const kind: FetchPlanNodeKind =
    fetch.operationKind === 'subscription' ? 'Subscription' : fetch.kind;

  return {
    id: `fetch-${fetch.id}`,
    title: `[${fetch.id}] ${fetch.subgraph}`,
    icon: fetchPlanNodeIcon(kind, !!defer),
    content: () => (
      <div className="flex flex-col gap-2">
        <Row label="Kind" value={fetch.operationKind ?? fetch.kind} />
        {types.length > 0 && <Row label="Entity" value={types.join(', ')} />}
        {merge.length > 0 && (
          <Row
            label="Path"
            value={merge.length > 1 ? `${merge[0]} +${merge.length - 1}` : merge[0]}
            title={merge.join(',\n')}
          />
        )}
        {fetch.variables.length > 0 && (
          <Row label="Variables" value={fetch.variables.map(v => `$${v}`).join(', ')} />
        )}
        {defer && (
          <Row
            label="Defer"
            value={defer.label ?? `#${defer.id}`}
            title={`${defer.path}\n${defer.selection ?? ''}`}
          />
        )}
        <Details
          title={`${fetch.kind} [${fetch.id}] ${fetch.subgraph}`}
          value={renderFetch(fetch)}
        />
      </div>
    ),
  };
}

/** Each fetch, with an edge from every fetch it waits for */
export function FetchPlanTree(props: { plan: FetchPlan }) {
  const nodes = useMemo(() => {
    const defers = props.plan.defers ?? [];
    const start: FlowNode = {
      id: 'start',
      title: '',
      icon: fetchPlanNodeIcon('Start', false),
      maxWidth: 42,
      next: [],
    };
    const fetches = props.plan.fetches.map(fetch => fetchNode(fetch, defers));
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

  return <Flow nodes={nodes} />;
}
