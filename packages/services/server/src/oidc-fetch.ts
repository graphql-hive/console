import dns from 'node:dns';
import { isIP, type LookupFunction } from 'node:net';
import { Agent, fetch as undiciFetch } from 'undici';
import {
  isPrivateAddress,
  normalizeHostname,
} from '@hive/api/modules/oidc-integrations/lib/private-network';
import { createBrokerFetch, type RequestBroker } from './oauth-fetch';

const REQUEST_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 1024 * 1024;

/** A failed request to an OIDC provider. The message is safe to show to the organization. */
export class OIDCRequestError extends Error {
  name = 'OIDCRequestError';
}

class PrivateAddressError extends OIDCRequestError {
  constructor(hostname: string) {
    super(`The host '${hostname}' points to a private network address, which is not allowed.`);
  }
}

type FetchResponse = Pick<Response, 'status' | 'body'>;

export type OIDCResponse = { status: number; body: string };

/**
 * Creates the function for calling the endpoints an organization configured for its OIDC provider.
 * These URLs are not trusted: direct requests can not reach private network addresses, unless the
 * operator allowed the host. The request broker runs outside of our network and needs no such check.
 */
export function createOIDCFetch(options: {
  requestBroker: RequestBroker | null;
  allowedPrivateHosts: readonly string[];
  timeoutMs?: number;
  maxResponseBytes?: number;
}) {
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const maxResponseBytes = options.maxResponseBytes ?? MAX_RESPONSE_BYTES;
  const allowedPrivateHosts = new Set(options.allowedPrivateHosts);

  // Checking the addresses the socket connects to, instead of resolving the host up front, leaves
  // no gap in which the DNS record can change.
  const lookup: LookupFunction = (hostname, lookupOptions, callback) => {
    dns.lookup(hostname, { ...lookupOptions, all: true }, (error, addresses) => {
      if (error) {
        callback(error, '', 0);
        return;
      }
      if (
        !allowedPrivateHosts.has(normalizeHostname(hostname)) &&
        addresses.some(({ address }) => isPrivateAddress(address))
      ) {
        callback(new PrivateAddressError(hostname), '', 0);
        return;
      }
      if (lookupOptions.all) {
        callback(null, addresses);
        return;
      }
      callback(null, addresses[0].address, addresses[0].family);
    });
  };

  const dispatcher = new Agent({ connect: { lookup } });
  const brokerFetch = options.requestBroker
    ? createBrokerFetch(fetch, options.requestBroker)
    : null;

  async function directFetch(
    url: string,
    init: { method: 'GET' | 'POST'; headers: Record<string, string>; body?: URLSearchParams },
    signal: AbortSignal,
  ): Promise<FetchResponse> {
    const { protocol, hostname } = new URL(url);
    if (protocol !== 'http:' && protocol !== 'https:') {
      throw new OIDCRequestError('Only http and https URLs are supported.');
    }

    // IP addresses are never passed to `lookup`.
    const host = normalizeHostname(hostname);
    if (isIP(host) && !allowedPrivateHosts.has(host) && isPrivateAddress(host)) {
      throw new PrivateAddressError(host);
    }

    const response = await undiciFetch(url, {
      method: init.method,
      headers: init.headers,
      body: init.body?.toString(),
      redirect: 'manual',
      signal,
      dispatcher,
    });

    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel();
      throw new OIDCRequestError(
        `The endpoint responded with a redirect (HTTP Status: ${response.status}). Redirects are not followed, please configure the final URL.`,
      );
    }

    return response as FetchResponse;
  }

  return async function oidcFetch(
    url: string,
    init: { method: 'GET' | 'POST'; headers: Record<string, string>; body?: URLSearchParams },
  ): Promise<OIDCResponse> {
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      const response = brokerFetch
        ? await brokerFetch(url, { ...init, signal })
        : await directFetch(url, init, signal);
      return { status: response.status, body: await readBody(response, maxResponseBytes) };
    } catch (error) {
      throw toRequestError(error, signal, timeoutMs);
    }
  };
}

async function readBody(response: FetchResponse, maxBytes: number): Promise<string> {
  if (!response.body) {
    return '';
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  // Leaving the loop by throwing cancels the stream.
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > maxBytes) {
      throw new OIDCRequestError(`The response is larger than ${maxBytes} bytes.`);
    }
    chunks.push(chunk);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

function toRequestError(error: unknown, signal: AbortSignal, timeoutMs: number): OIDCRequestError {
  if (error instanceof OIDCRequestError) {
    return error;
  }
  if (signal.aborted) {
    return new OIDCRequestError(`The request timed out after ${timeoutMs}ms.`, { cause: error });
  }
  // `fetch` wraps the errors of the connection.
  const cause = error instanceof Error ? error.cause : null;
  if (cause instanceof OIDCRequestError) {
    return cause;
  }
  const code = cause instanceof Error && 'code' in cause ? ` (${String(cause.code)})` : '';
  return new OIDCRequestError(`The request failed${code}.`, { cause: error });
}

function truncate(input: string, maxLength: number): string {
  return input.length > maxLength ? input.slice(0, maxLength) + '…' : input;
}

function parseJSONObject(body: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(body);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Describes an error response of a token endpoint for the OIDC debug log. Only includes the
 * standard OAuth error properties, as the body could come from anything the server can reach.
 */
export function describeTokenErrorBody(body: string): string {
  const json = parseJSONObject(body);
  const details = ['error', 'error_description'].flatMap(name => {
    const value = json?.[name];
    return typeof value === 'string' ? [`${name}: '${truncate(value, 300)}'`] : [];
  });
  return details.length > 0
    ? details.join(', ')
    : 'The response body did not contain an OAuth error';
}

/** Describes a userinfo response for the OIDC debug log. Never includes any values. */
export function describeUserInfoBody(body: string): string {
  const json = parseJSONObject(body);
  if (!json) {
    return 'The response body is not a JSON object';
  }
  const names = Object.keys(json).map(name => `'${truncate(name, 50)}'`);
  return names.length > 0
    ? `Received properties: ${truncate(names.join(', '), 1000)}`
    : 'The response body is an empty JSON object';
}
