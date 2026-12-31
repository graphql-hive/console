/** How many errors a GraphQL response holds, from its parsed body. */
export const errorCount = (result: unknown): number => {
  const errors = (result as { errors?: unknown } | undefined)?.errors;
  return Array.isArray(errors) ? errors.length : 0;
};

/** The response as JSON, or nothing when it isn't. */
export const parseResponse = (response: string): unknown => {
  try {
    return JSON.parse(response);
  } catch {
    return undefined;
  }
};
