import { describe, expect, it, vi } from 'vitest';
import { parseSavedCollections } from '../store/store/saved-state';
import { createLocalCollections } from './local-collections';
import { configCollections } from './provider-config';

const content = { query: '{ a }', variables: '', headers: [], extensions: '' };

const setup = () => {
  const save = vi.fn();
  const { store, handlers } = createLocalCollections({
    config: configCollections([
      {
        id: 'config',
        name: 'From config',
        operations: [
          { id: 'one', name: 'One', query: '{ one }', headers: '{"x-a":"1","n":2}' },
          { id: 'two', name: 'Two', query: '{ two }', headers: 'not json' },
        ],
      },
    ]),
    saved: [
      { id: 'config', name: 'Clash', operations: [] },
      { id: 'mine', name: 'Mine', operations: [{ id: 'op', name: 'Op', query: '{ op }' }] },
    ],
    save,
  });
  const mine = () => store.getState().own.find(collection => collection.id === 'mine');
  return { store, handlers, save, mine };
};

describe('local collections', () => {
  it('lists config collections first and read-only, and drops a saved one with the same id', () => {
    const { store } = setup();
    const [config, mine, ...rest] = store.getState().list;

    expect(rest).toEqual([]);
    expect(config).toMatchObject({ id: 'config', name: 'From config', readOnly: true });
    expect(config?.operations.map(operation => operation.headers)).toEqual([
      [{ name: 'x-a', value: '1', enabled: true }],
      [],
    ]);
    expect(mine).toMatchObject({ id: 'mine', name: 'Mine' });
    expect(mine?.readOnly).toBeUndefined();
  });

  it("changes and saves a person's own collection with each handler", async () => {
    const { store, handlers, save, mine } = setup();

    await handlers.onRename('mine', 'Renamed');
    expect(mine()?.name).toBe('Renamed');

    await handlers.onRenameOperation({ collectionId: 'mine', operationId: 'op' }, 'Again');
    expect(mine()?.operations[0]?.name).toBe('Again');

    const added = await handlers.onSave({ name: 'New', collectionId: 'mine', ...content });
    expect(added?.operationId).toMatch(/^[0-9a-f]{24}$/);
    const over = await handlers.onSave({
      name: 'Over',
      collectionId: 'mine',
      operationId: 'op',
      ...content,
    });
    expect(over).toEqual({ operationId: 'op' });
    expect(mine()?.operations.map(operation => operation.name)).toEqual(['Over', 'New']);

    await handlers.onDeleteOperation({ collectionId: 'mine', operationId: 'op' });
    expect(mine()?.operations.map(operation => operation.name)).toEqual(['New']);

    const { id } = await handlers.onCreate('Second');
    expect(store.getState().list.map(collection => collection.id)).toEqual(['config', 'mine', id]);

    await handlers.onDelete('mine');
    expect(save).toHaveBeenCalledTimes(7);
    expect(save).toHaveBeenLastCalledWith([{ id, name: 'Second', operations: [] }]);
  });

  it('refuses every change to a config collection and saves nothing', () => {
    const { store, handlers, save } = setup();
    const before = store.getState().list;
    const operation = { collectionId: 'config', operationId: 'one' };

    expect(() => handlers.onRename('config', 'x')).toThrow();
    expect(() => handlers.onDelete('config')).toThrow();
    expect(() => handlers.onSave({ name: 'x', collectionId: 'config', ...content })).toThrow();
    expect(() => handlers.onRenameOperation(operation, 'x')).toThrow();
    expect(() => handlers.onDeleteOperation(operation)).toThrow();

    expect(store.getState().list).toBe(before);
    expect(save).not.toHaveBeenCalled();
  });

  it('reads a malformed saved list as no collections', () => {
    expect(parseSavedCollections({ id: 'a' })).toEqual([]);
    expect(
      parseSavedCollections([
        { id: 'a', name: 'A', operations: [{ id: 'ok', name: 'Ok', query: '{ a }' }, { id: 1 }] },
        { id: 'a', name: 'Twice', operations: [] },
        { id: 'b', operations: [] },
        'junk',
      ]),
    ).toEqual([{ id: 'a', name: 'A', operations: [{ id: 'ok', name: 'Ok', query: '{ a }' }] }]);
  });
});
