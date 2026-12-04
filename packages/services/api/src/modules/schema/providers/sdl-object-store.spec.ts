import 'reflect-metadata';
import { describe, expect, test, vi } from 'vitest';
import { sdlSha256 } from '@hive/storage';
import { NoopLogger } from '../../shared/providers/logger';
import type { S3Writer } from '../../shared/providers/s3-writer';
import { SdlObjectStore } from './sdl-object-store';
import type { SdlObjectWriteCache } from './sdl-object-write-cache';

const sdl = 'type Query { hello: String }';

/** An in-memory `SdlObjectWriteCache`, keyed by object key. */
function createWriteCache() {
  const written = new Set<string>();
  return {
    written,
    wasWritten: vi.fn(async (key: string) => written.has(key)),
    markWritten: vi.fn(async (key: string) => {
      written.add(key);
    }),
  };
}

function createStore(statusCodes: number[]) {
  const writeConcurrently = vi.fn(async (key: string) =>
    statusCodes.map((statusCode, index) => ({
      statusCode,
      url: `http://bucket-${index}.local/${key}`,
    })),
  );
  const writeCache = createWriteCache();
  const store = new SdlObjectStore(
    { writeConcurrently } as unknown as S3Writer,
    writeCache as unknown as SdlObjectWriteCache,
    new NoopLogger(),
  );
  return { store, writeConcurrently, writeCache };
}

describe('SdlObjectStore', () => {
  test('fails if the primary bucket rejects the write', async () => {
    const { store } = createStore([500, 200]);
    await expect(store.put('org-1', sdl)).rejects.toThrow('Unexpected status code 500');
  });

  test('fails if the mirror rejects the write', async () => {
    const { store } = createStore([200, 503]);
    await expect(store.put('org-1', sdl)).rejects.toThrow('Unexpected status code 503');
  });

  test('does not write an SDL again after a successful write', async () => {
    const { store, writeConcurrently } = createStore([200, 200]);

    expect(await store.put('org-1', sdl)).toBe(sdlSha256(sdl));
    expect(await store.put('org-1', sdl)).toBe(sdlSha256(sdl));
    await store.put('org-2', sdl);

    expect(writeConcurrently.mock.calls.map(call => call[0])).toEqual([
      `sdl/org-1/sha256/${sdlSha256(sdl)}`,
      `sdl/org-2/sha256/${sdlSha256(sdl)}`,
    ]);
  });

  test('remembers a successful write', async () => {
    const { store, writeCache } = createStore([200, 200]);

    await store.put('org-1', sdl);

    expect([...writeCache.written]).toEqual([`sdl/org-1/sha256/${sdlSha256(sdl)}`]);
  });

  test('writes an SDL again after a failed write', async () => {
    const { store, writeConcurrently } = createStore([200, 503]);

    await expect(store.put('org-1', sdl)).rejects.toThrow('Unexpected status code 503');
    await expect(store.put('org-1', sdl)).rejects.toThrow('Unexpected status code 503');

    expect(writeConcurrently).toHaveBeenCalledTimes(2);
  });

  test('putMany writes each distinct SDL once and skips missing ones', async () => {
    const { store, writeConcurrently } = createStore([200, 200]);
    const other = 'type Query { other: String }';

    await store.putMany('org-1', [sdl, null, other, undefined, sdl]);

    expect(writeConcurrently.mock.calls.map(call => call[0]).sort()).toEqual(
      [`sdl/org-1/sha256/${sdlSha256(sdl)}`, `sdl/org-1/sha256/${sdlSha256(other)}`].sort(),
    );
  });
});
