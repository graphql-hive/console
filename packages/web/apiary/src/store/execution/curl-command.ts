import { parseEnvironment, withEnvironment, withEnvironmentDeep } from './environment';
import { parseExtensions, parseVariables } from './parse-variables';

export type CurlRequest = {
  endpoint: string;
  headers: Record<string, string>;
  query: string;
  variables?: Record<string, unknown>;
  extensions?: Record<string, unknown>;
  operationName?: string;
};

// Inside single quotes a shell reads everything as written, except the quote itself.
const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

/** The request as a curl command, for a terminal or a bug report. */
export const curlCommand = ({
  endpoint,
  headers,
  query,
  variables,
  extensions,
  operationName,
}: CurlRequest) =>
  [
    `curl ${quote(endpoint)}`,
    `-H ${quote('content-type: application/json')}`,
    ...Object.entries(headers).map(([name, value]) => `-H ${quote(`${name}: ${value}`)}`),
    `--data-raw ${quote(JSON.stringify({ query, variables, operationName, extensions }))}`,
  ].join(' \\\n  ');

export type CurlRun = {
  endpoint: string;
  headers: Record<string, string>;
  query: string;
  /** The variables as written, JSON5 included. */
  variables: string;
  /** The extensions as written, JSON5 included. */
  extensions: string;
  operationName?: string;
  /** The environment as written. Its values are filled in, as a run fills them in. */
  environment: string;
};

/** What a run would send, as a curl command. */
export const curlOfRun = ({
  endpoint,
  headers,
  variables,
  extensions,
  environment,
  ...request
}: CurlRun) => {
  const values = parseEnvironment(environment);
  const parsed = parseVariables(variables);
  const parsedExtensions = parseExtensions(extensions);
  return curlCommand({
    ...request,
    endpoint: withEnvironment(endpoint, values),
    headers: withEnvironmentDeep(headers, values),
    variables: parsed.ok ? withEnvironmentDeep(parsed.value, values) : undefined,
    extensions: parsedExtensions.ok
      ? withEnvironmentDeep(parsedExtensions.value, values)
      : undefined,
  });
};
