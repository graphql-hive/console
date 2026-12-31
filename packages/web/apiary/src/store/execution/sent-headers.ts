import type { ExecutionSlice, HeaderPair } from '../slices/execution/types';

type HeaderState = Pick<ExecutionSlice, 'providedHeaders' | 'providedHeadersOff' | 'customHeaders'>;

/** Whether one of these headers that is on has this name. Header names ignore case. */
export const isReplaced = (name: string, over: readonly HeaderPair[]) =>
  over.some(pair => pair.enabled && pair.name.trim().toLowerCase() === name.trim().toLowerCase());

/**
 * The headers an operation is sent with: the provided ones that are on, then the person's own for
 * every document, then the document's own. A later header takes the place of an earlier one with
 * the same name. Without `documentHeaders`, the headers every document gets, as for introspection.
 */
export const sentHeaders = (
  { providedHeaders, providedHeadersOff, customHeaders }: HeaderState,
  documentHeaders: readonly HeaderPair[] = [],
): Record<string, string> => {
  const sent: Record<string, string> = {};
  for (const [name, value] of Object.entries(providedHeaders)) {
    if (!providedHeadersOff.includes(name)) sent[name] = value;
  }
  for (const pair of [...customHeaders, ...documentHeaders]) {
    const name = pair.name.trim();
    if (!pair.enabled || !name) continue;
    for (const earlier of Object.keys(sent)) {
      if (earlier.toLowerCase() === name.toLowerCase()) delete sent[earlier];
    }
    sent[name] = pair.value;
  }
  return sent;
};
