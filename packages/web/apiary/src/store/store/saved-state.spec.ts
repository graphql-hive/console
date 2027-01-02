import { describe, expect, it } from 'vitest';
import {
  parseSavedDocuments,
  parseSavedHeaders,
  parseSavedRecentRuns,
  parseSavedSettings,
} from './saved-state';

describe('what a host stored', () => {
  it('keeps documents that fit and points at one that is open', () => {
    const documents = [
      { id: 'a', query: '{ a }', variables: '', extra: 'from a later release' },
      { id: 'b', query: '{ b }', variables: '{}', title: 'Second' },
    ];

    expect(parseSavedDocuments({ documents, activeDocumentId: 'b' })?.activeDocumentId).toBe('b');
    expect(parseSavedDocuments({ documents, activeDocumentId: 'gone' })?.activeDocumentId).toBe(
      'a',
    );
  });

  it('gives up on documents it cannot use, so the host starts from its own', () => {
    const one = { id: 'a', query: '{ a }', variables: '' };

    expect(parseSavedDocuments(undefined)).toBeUndefined();
    expect(parseSavedDocuments({ documents: 'no' })).toBeUndefined();
    expect(parseSavedDocuments({ documents: [one, { ...one }] })).toBeUndefined();
    expect(parseSavedDocuments({ documents: [{ ...one, query: 1 }] })).toBeUndefined();
  });

  it('drops the recent runs and headers that do not fit and keeps their neighbors', () => {
    const run = { at: 1, query: '{ a }', variables: '', failed: false };
    expect(parseSavedRecentRuns([run, { ...run, at: 'yesterday' }, null])).toEqual([run]);
    expect(parseSavedRecentRuns('none')).toEqual([]);

    const pair = { name: 'a', value: '1', enabled: false };
    expect(
      parseSavedHeaders({ custom: [pair, { name: 'b', value: 2 }], providedOff: ['x', 3] }),
    ).toEqual({ custom: [pair], providedOff: ['x'] });
    expect(parseSavedHeaders(null)).toEqual({ custom: [], providedOff: [] });
  });

  it('keeps a valid setting beside one that is not', () => {
    expect(
      parseSavedSettings({
        showFieldTypes: true,
        objectFieldInsertionMode: 'nonsense',
        timeoutSeconds: -1,
        subscriptionProtocol: 'ws',
        credentials: 'everything',
        appearance: 'dark',
      }),
    ).toEqual({ showFieldTypes: true, subscriptionProtocol: 'ws', appearance: 'dark' });
    expect(parseSavedSettings({ theme: 'synthwave' })).toEqual({ theme: 'synthwave' });
    expect(parseSavedSettings({ theme: 'nope', appearance: 'dim' })).toEqual({});
    expect(parseSavedSettings('yes please')).toEqual({});
  });
});
