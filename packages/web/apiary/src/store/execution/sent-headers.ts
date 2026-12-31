import type { ExecutionSlice } from '../slices/execution/types';

type HeaderState = Pick<ExecutionSlice, 'providedHeaders' | 'providedHeadersOff' | 'customHeaders'>;

/** Whether one of the person's headers that is on has this name. Header names ignore case. */
export const isReplaced = (name: string, customHeaders: HeaderState['customHeaders']) =>
  customHeaders.some(
    pair => pair.enabled && pair.name.trim().toLowerCase() === name.trim().toLowerCase(),
  );

/**
 * The headers an operation is sent with: the provided ones that are on, then the person's own that
 * are on. One of the person's takes the place of a provided header with the same name.
 */
export const sentHeaders = ({
  providedHeaders,
  providedHeadersOff,
  customHeaders,
}: HeaderState): Record<string, string> => {
  const sent: Record<string, string> = {};
  for (const [name, value] of Object.entries(providedHeaders)) {
    if (providedHeadersOff.includes(name) || isReplaced(name, customHeaders)) continue;
    sent[name] = value;
  }
  for (const pair of customHeaders) {
    const name = pair.name.trim();
    if (!pair.enabled || !name) continue;
    for (const earlier of Object.keys(sent)) {
      if (earlier.toLowerCase() === name.toLowerCase()) delete sent[earlier];
    }
    sent[name] = pair.value;
  }
  return sent;
};
