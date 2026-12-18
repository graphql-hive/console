import type { FetchPlan } from './schema';

/**
 * When each fetch can run: wave 1 needs nothing, wave n needs something from wave n - 1.
 * Fetches of one wave run at the same time.
 */
export function fetchWaves(plan: FetchPlan): Map<number, number> {
  const byId = new Map(plan.fetches.map(f => [f.id, f]));
  const waves = new Map<number, number>();
  const wave = (id: number, seen: Set<number>): number => {
    const known = waves.get(id);
    if (known != null) return known;
    const fetch = byId.get(id);
    // a cycle or a missing id can't come from the router, but don't loop on one
    if (!fetch || seen.has(id)) return 1;
    seen.add(id);
    const w = 1 + Math.max(0, ...fetch.after.map(a => wave(a, seen)));
    waves.set(id, w);
    return w;
  };
  for (const f of plan.fetches) wave(f.id, new Set());
  return waves;
}

/** The fetches that need each fetch */
export function neededBy(plan: FetchPlan): Map<number, number[]> {
  const out = new Map<number, number[]>();
  for (const f of plan.fetches) {
    for (const a of f.after) out.set(a, [...(out.get(a) ?? []), f.id]);
  }
  return out;
}

export function planSummary(plan: FetchPlan) {
  const waves = fetchWaves(plan);
  return {
    fetches: plan.fetches.length,
    subgraphs: new Set(plan.fetches.map(f => f.subgraph)).size,
    waves: Math.max(0, ...waves.values()),
    defers: plan.defers?.length ?? 0,
  };
}
