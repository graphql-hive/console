import { describe, expect, it } from 'vitest';
import { createApiaryStore } from '../../store/create-apiary-store';

describe('settings slice', () => {
  it('defaults to hiding field types', () => {
    expect(createApiaryStore().getState().showFieldTypes).toBe(false);
  });

  it('sets and toggles', () => {
    const store = createApiaryStore();

    store.getState().setShowFieldTypes(true);
    expect(store.getState().showFieldTypes).toBe(true);

    store.getState().toggleShowFieldTypes();
    expect(store.getState().showFieldTypes).toBe(false);

    store.getState().toggleShowFieldTypes();
    store.getState().toggleShowFieldTypes();
    expect(store.getState().showFieldTypes).toBe(false);
  });

  it('flips the insertion mode between the two modes', () => {
    const store = createApiaryStore();

    expect(store.getState().objectFieldInsertionMode).toBe('typename');

    store.getState().toggleObjectFieldInsertionMode();
    expect(store.getState().objectFieldInsertionMode).toBe('bare');

    store.getState().toggleObjectFieldInsertionMode();
    expect(store.getState().objectFieldInsertionMode).toBe('typename');
  });
});
