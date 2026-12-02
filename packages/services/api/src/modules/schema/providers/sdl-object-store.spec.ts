import 'reflect-metadata';
import { describe, expect, test, vi } from 'vitest';
import { sdlSha256 } from '@hive/storage';
import { NoopLogger } from '../../shared/providers/logger';
import type { S3Writer } from '../../shared/providers/s3-writer';
import { SdlObjectStore } from './sdl-object-store';

const sdl = 'type Query { hello: String }';

function createStore(statusCodes: number[]) {
  const writeConcurrently = vi.fn(async (key: string) =>
    statusCodes.map((statusCode, index) => ({
      statusCode,
      url: `http://bucket-${index}.local/${key}`,
    })),
  );
  const store = new SdlObjectStore({ writeConcurrently } as unknown as S3Writer, new NoopLogger());
  return { store, writeConcurrently };
}

describe('SdlObjectStore', () => {
  test('writes the SDL to every destination under its content address', async () => {
    const { store, writeConcurrently } = createStore([200, 200]);

    const sha256 = await store.put('org-1', sdl);

    expect(sha256).toBe(sdlSha256(sdl));
    expect(writeConcurrently).toHaveBeenCalledTimes(1);
    expect(writeConcurrently).toHaveBeenCalledWith(`sdl/org-1/sha256/${sha256}`, 'sdl_object', {
      headers: { 'content-type': 'text/plain; charset=utf-8' },
      body: sdl,
    });
  });

  test('fails if the primary bucket rejects the write', async () => {
    const { store } = createStore([500, 200]);
    await expect(store.put('org-1', sdl)).rejects.toThrow('Unexpected status code 500');
  });

  test('fails if the mirror rejects the write', async () => {
    const { store } = createStore([200, 503]);
    await expect(store.put('org-1', sdl)).rejects.toThrow('Unexpected status code 503');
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
