import { getOperationAST, Kind, visit, type DocumentNode } from 'graphql';

/**
 * How long `request` takes to answer.
 * - `instant`: on the next tick.
 * - `realistic`: a random time that depends on how much is asked.
 * - `slow`: the same, four times longer, to look at loading states.
 * - `stalled`: never, so a screen stays loading.
 * - `offline`: fails the way a dropped connection does.
 */
export type Network = 'instant' | 'realistic' | 'slow' | 'stalled' | 'offline';

type Weight = 'lookup' | 'list' | 'usage' | 'mutation';

// Picked to feel like a hosted API, not measured from one.
const milliseconds: Record<Weight, readonly [number, number]> = {
  lookup: [80, 250],
  list: [150, 600],
  usage: [400, 1500],
  mutation: [200, 700],
};

/** Fields the API computes from usage data, which take it the longest. */
const usageFields = new Set([
  'clientStats',
  'clientStatsByTargets',
  'fieldListStats',
  'fieldStats',
  'metricAlertRuleStateLog',
  'monthlyUsage',
  'operationsStats',
  'requestsOverTime',
  'schemaCoordinateStats',
  'totalRequests',
  'trace',
  'traces',
  'tracesStatusBreakdown',
  'usageEstimation',
]);

const weights = new WeakMap<DocumentNode, Weight>();

function weigh(document: DocumentNode): Weight {
  let weight = weights.get(document);
  if (!weight) {
    weight = getOperationAST(document)?.operation === 'mutation' ? 'mutation' : 'lookup';
    if (weight === 'lookup') {
      let found: Weight = 'lookup';
      visit(document, {
        [Kind.FIELD](field) {
          if (usageFields.has(field.name.value)) {
            found = 'usage';
          } else if (found === 'lookup' && ['edges', 'nodes'].includes(field.name.value)) {
            found = 'list';
          }
        },
      });
      weight = found;
    }
    weights.set(document, weight);
  }
  return weight;
}

/** The wait before an answer, in milliseconds. One request in twenty takes far longer than the rest. */
export function delay(network: Network, document: DocumentNode, random: () => number): number {
  if (network === 'instant') {
    return 0;
  }
  if (network === 'stalled') {
    return Infinity;
  }
  if (network === 'offline') {
    return 40;
  }
  const [least, most] = milliseconds[weigh(document)];
  const usual = least + (most - least) * random();
  const wait = random() < 0.05 ? most * 2 : usual;
  return Math.round(network === 'slow' ? wait * 4 : wait);
}
