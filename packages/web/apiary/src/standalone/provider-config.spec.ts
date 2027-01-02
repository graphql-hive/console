import { describe, expect, it } from 'vitest';
import {
  pageStorage,
  readSaved,
  storeChanges,
  toProviderConfig,
  type Saved,
} from './provider-config';

const PAGE = 'http://localhost:4000/graphql';

const memory = (entries: Record<string, string> = {}) => {
  const items = new Map(Object.entries(entries));
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  } as Storage;
  return { items, page: pageStorage(() => storage, '/graphql') };
};

const settings = {
  objectFieldInsertionMode: 'typename',
  showFieldTypes: false,
  openDocuments: 'list',
  credentials: 'include',
  timeoutSeconds: 10,
  useGetForQueries: false,
  subscriptionProtocol: 'ws',
  theme: 'hive',
  appearance: 'system',
} as const;

describe('toProviderConfig', () => {
  it('sends operations to the page URL, or to the endpoint resolved against it', () => {
    expect(toProviderConfig({}, {}, PAGE).connection).toEqual({ endpoint: PAGE });
    expect(
      toProviderConfig({ endpoint: '/api', subscriptionsEndpoint: '/api/stream' }, {}, PAGE)
        .connection,
    ).toEqual({
      endpoint: 'http://localhost:4000/api',
      subscriptionsEndpoint: 'http://localhost:4000/api/stream',
    });
  });

  it('adds no key for what is unset, and puts a saved setting over the host one', () => {
    expect(toProviderConfig({}, {}, PAGE).defaults).toEqual({});

    const host = { credentials: 'include', timeoutSeconds: 30 } as const;
    const saved: Saved = { settings: { timeoutSeconds: 5 }, collections: [] };
    expect(toProviderConfig({ settings: host }, saved, PAGE).defaults).toEqual({
      settings: { credentials: 'include', timeoutSeconds: 5 },
    });

    const closed = { documents: { documents: [] } };
    expect(toProviderConfig({ defaultCollections: [] }, closed, PAGE).defaults).toEqual({
      documents: [],
      activeDocumentId: undefined,
    });
  });
});

describe('page storage', () => {
  it('gives back every key as stored, and stores only the settings a person changed', () => {
    const { items, page } = memory();
    const onChange = storeChanges(page, { credentials: 'include' });
    const stored = {
      documents: {
        documents: [{ id: 'a', query: '{ a }', variables: '', headers: [], extensions: '' }],
        activeDocumentId: 'a',
      },
      recentRuns: [{ at: 1, query: '{ a }', variables: '', failed: false }],
      environment: 'token=1',
      headers: { custom: [{ name: 'x', value: '1', enabled: true }], providedOff: ['y'] },
      preflightScript: 'lab.environment.set("a", 1)',
      preflightEnabled: true,
      preflightApprovedScript: 'lab.environment.set("a", 1)',
    } satisfies Saved;

    for (const [key, value] of Object.entries(stored)) {
      (onChange[key as keyof typeof stored] as (value: unknown) => void)(value);
    }
    onChange.settings({ ...settings, timeoutSeconds: 5, appearance: 'dark' });
    page.write('collections', [{ id: 'c', name: 'Mine', operations: [] }]);

    expect(readSaved(page)).toEqual({
      ...stored,
      settings: { timeoutSeconds: 5, appearance: 'dark' },
      collections: [{ id: 'c', name: 'Mine', operations: [] }],
    });
    expect([...items.keys()].every(key => key.startsWith('apiary:/graphql:'))).toBe(true);

    onChange.settings(settings);
    onChange.preflightApprovedScript(undefined);
    expect(readSaved(page)).not.toHaveProperty('settings');
    expect(readSaved(page)).not.toHaveProperty('preflightApprovedScript');
  });

  it('counts bad JSON, a wrong type and blocked storage as nothing saved', () => {
    const { page } = memory({
      'apiary:/graphql:documents': '{',
      'apiary:/graphql:environment': '5',
      'apiary:/graphql:preflightEnabled': '"yes"',
      'apiary:/graphql:recentRuns': '{"at":1}',
    });
    expect(readSaved(page)).toEqual({ recentRuns: [] });

    const blocked = pageStorage(() => {
      throw new Error('blocked');
    }, '/graphql');
    expect(readSaved(blocked)).toEqual({});
    expect(() => blocked.write('environment', 'a=1')).not.toThrow();
  });
});
