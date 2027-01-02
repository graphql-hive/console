import type { HeaderPair } from '../slices/execution/types';

/** An operation as a link carries it. It opens with `openOperation` as it is. */
export type SharedOperation = {
  query: string;
  variables?: string;
  extensions?: string;
  headers?: HeaderPair[];
  title?: string;
};

/** The longest link Copy link offers. Longer ones are cut off by servers and chat apps. */
export const SHARE_LINK_MAX_LENGTH = 8000;

const VERSION = '1.';
// Far more than a link under the cap inflates to, so a crafted link can't fill the page's memory.
const MAX_INFLATED_BYTES = 1024 * 1024;

type Payload = { q: string; v?: string; e?: string; h?: HeaderPair[]; t?: string };

const toBase64Url = (bytes: Uint8Array) => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
};

const fromBase64Url = (text: string) => {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
};

// Through Response rather than Blob: jsdom's Blob has no stream().
const through = (
  bytes: Uint8Array<ArrayBuffer>,
  stream: TransformStream<BufferSource, Uint8Array>,
) => new Response(bytes).body!.pipeThrough(stream);

const readCapped = async (stream: ReadableStream<Uint8Array>) => {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_INFLATED_BYTES) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return joined;
};

/**
 * The operation as the text of a share link. Headers go in only with `headers`; empty fields are
 * left out.
 */
export const encodeSharedOperation = async (
  operation: SharedOperation,
  { headers = false }: { headers?: boolean } = {},
): Promise<string> => {
  const payload: Payload = { q: operation.query };
  if (operation.variables?.trim()) payload.v = operation.variables;
  if (operation.extensions?.trim()) payload.e = operation.extensions;
  const named = headers ? (operation.headers ?? []).filter(pair => pair.name.trim()) : [];
  if (named.length) payload.h = named.map(({ name, value, enabled }) => ({ name, value, enabled }));
  if (operation.title) payload.t = operation.title;
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const compressed = await new Response(
    through(bytes, new CompressionStream('deflate-raw')),
  ).arrayBuffer();
  return VERSION + toBase64Url(new Uint8Array(compressed));
};

const isHeader = (value: unknown): value is HeaderPair =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as HeaderPair).name === 'string' &&
  typeof (value as HeaderPair).value === 'string' &&
  typeof (value as HeaderPair).enabled === 'boolean';

const optionalString = (value: unknown) => value === undefined || typeof value === 'string';

/** The operation in a share link's text, or undefined for anything that isn't one. */
export const decodeSharedOperation = async (text: string): Promise<SharedOperation | undefined> => {
  if (!text.startsWith(VERSION)) return undefined;
  const data = text.slice(VERSION.length);
  if (!/^[\w-]+$/.test(data)) return undefined;
  try {
    const inflated = await readCapped(
      through(fromBase64Url(data), new DecompressionStream('deflate-raw')),
    );
    if (!inflated) return undefined;
    const payload: unknown = JSON.parse(new TextDecoder().decode(inflated));
    if (typeof payload !== 'object' || payload === null) return undefined;
    const { q, v, e, h, t } = payload as Record<string, unknown>;
    if (typeof q !== 'string' || !optionalString(v) || !optionalString(e) || !optionalString(t)) {
      return undefined;
    }
    if (h !== undefined && !(Array.isArray(h) && h.every(isHeader))) return undefined;
    const operation: SharedOperation = { query: q };
    if (v !== undefined) operation.variables = v as string;
    if (e !== undefined) operation.extensions = e as string;
    if (h !== undefined) {
      operation.headers = (h as HeaderPair[]).map(({ name, value, enabled }) => ({
        name,
        value,
        enabled,
      }));
    }
    if (t !== undefined) operation.title = t as string;
    return operation;
  } catch {
    return undefined;
  }
};
