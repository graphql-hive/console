export type CurlRequest = {
  endpoint: string;
  headers: Record<string, string>;
  query: string;
  variables?: Record<string, unknown>;
  operationName?: string;
};

// Inside single quotes a shell reads everything as written, except the quote itself.
const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

/** The request as a curl command, for a terminal or a bug report. */
export const curlCommand = ({ endpoint, headers, query, variables, operationName }: CurlRequest) =>
  [
    `curl ${quote(endpoint)}`,
    `-H ${quote('content-type: application/json')}`,
    ...Object.entries(headers).map(([name, value]) => `-H ${quote(`${name}: ${value}`)}`),
    `--data-raw ${quote(JSON.stringify({ query, variables, operationName }))}`,
  ].join(' \\\n  ');
