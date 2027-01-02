import { describe, expect, it, vi } from 'vitest';
import { createApiaryStore } from './create-apiary-store';

describe('onChange', () => {
  it('hands each callback its own value and stays quiet for everything else', () => {
    const onChange = {
      documents: vi.fn(),
      recentRuns: vi.fn(),
      environment: vi.fn(),
      headers: vi.fn(),
      preflightScript: vi.fn(),
      preflightEnabled: vi.fn(),
      preflightApprovedScript: vi.fn(),
      settings: vi.fn(),
    };
    const store = createApiaryStore({ onChange });
    const { getState } = store;

    getState().setEndpoint('https://api.example.com/graphql');
    store.setState({ response: '{}', status: 'idle' });
    for (const callback of Object.values(onChange)) expect(callback).not.toHaveBeenCalled();

    getState().setQuery('{ a }');
    expect(onChange.documents).toHaveBeenLastCalledWith({
      activeDocumentId: getState().activeDocumentId,
      documents: [expect.objectContaining({ query: '{ a }' })],
    });

    getState().setEnvironment('a=1');
    expect(onChange.environment).toHaveBeenLastCalledWith('a=1');

    getState().setCustomHeaders([{ name: 'a', value: '1', enabled: false }]);
    getState().setProvidedHeaderEnabled('x-provided', false);
    expect(onChange.headers).toHaveBeenLastCalledWith({
      custom: [{ name: 'a', value: '1', enabled: false }],
      providedOff: ['x-provided'],
    });

    getState().setPreflightScript('lab.log(1)');
    expect(onChange.preflightScript).toHaveBeenLastCalledWith('lab.log(1)');
    getState().setPreflightEnabled(true);
    expect(onChange.preflightEnabled).toHaveBeenLastCalledWith(true);

    getState().setShowFieldTypes(true);
    expect(onChange.settings).toHaveBeenLastCalledWith(
      expect.objectContaining({ showFieldTypes: true, credentials: getState().credentials }),
    );

    expect(onChange.documents).toHaveBeenCalledTimes(1);
    expect(onChange.settings).toHaveBeenCalledTimes(1);
    expect(onChange.recentRuns).not.toHaveBeenCalled();
    expect(onChange.preflightApprovedScript).not.toHaveBeenCalled();

    const run = { query: '{ a }', variables: '', at: 1, failed: false };
    store.setState({ recentRuns: [run], preflightApprovedScript: 'lab.log(1)' });
    expect(onChange.recentRuns).toHaveBeenLastCalledWith([run]);
    expect(onChange.preflightApprovedScript).toHaveBeenLastCalledWith('lab.log(1)');
  });
});
