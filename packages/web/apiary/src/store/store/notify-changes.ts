import type { StoreApi } from 'zustand/vanilla';
import type { RecentRun, SavedHeaders } from '../slices/execution/types';
import {
  savedDocuments,
  savedHeaders,
  savedSettings,
  type ApiarySettings,
  type SavedDocuments,
} from './saved-state';
import type { AppState } from './types';

/**
 * Called when something worth keeping changes, with its new value, for the host to save where it
 * chooses. Each is called on every change, a keystroke included, so a host that writes to a server
 * waits for a pause first. What one hands over can be given back as the `defaults` entry of the
 * same name.
 */
export type ApiaryOnChange = {
  /** The open documents and which one is on screen. Responses are never included. */
  documents?: (saved: SavedDocuments) => void;
  recentRuns?: (runs: RecentRun[]) => void;
  /** Env variables as typed. A preflight script that sets one calls this too. */
  environment?: (environment: string) => void;
  headers?: (headers: SavedHeaders) => void;
  preflightScript?: (script: string) => void;
  preflightEnabled?: (enabled: boolean) => void;
  /** The script text the person approved, for a host that requires the review. */
  preflightApprovedScript?: (script: string | undefined) => void;
  settings?: (settings: ApiarySettings) => void;
};

const changed = <K extends keyof AppState>(state: AppState, previous: AppState, ...keys: K[]) =>
  keys.some(key => state[key] !== previous[key]);

/** Tells the host about each change. The callbacks are read per change, so they may be replaced. */
export const notifyChanges = (store: StoreApi<AppState>, callbacks: () => ApiaryOnChange) => {
  store.subscribe((state, previous) => {
    const onChange = callbacks();

    if (
      onChange.documents &&
      changed(
        state,
        previous,
        'documents',
        'activeDocumentId',
        'query',
        'variables',
        'headers',
        'extensions',
        'operationName',
        'savedCopy',
      )
    ) {
      onChange.documents(savedDocuments(state));
    }
    if (changed(state, previous, 'recentRuns')) onChange.recentRuns?.(state.recentRuns);
    if (changed(state, previous, 'environment')) onChange.environment?.(state.environment);
    if (onChange.headers && changed(state, previous, 'customHeaders', 'providedHeadersOff')) {
      onChange.headers(savedHeaders(state));
    }
    if (changed(state, previous, 'preflightScript')) {
      onChange.preflightScript?.(state.preflightScript);
    }
    if (changed(state, previous, 'preflightApprovedScript')) {
      onChange.preflightApprovedScript?.(state.preflightApprovedScript);
    }
    if (changed(state, previous, 'preflightEnabled')) {
      onChange.preflightEnabled?.(state.preflightEnabled);
    }
    if (
      onChange.settings &&
      changed(
        state,
        previous,
        'objectFieldInsertionMode',
        'showFieldTypes',
        'openDocuments',
        'credentials',
        'timeoutSeconds',
        'useGetForQueries',
        'subscriptionProtocol',
        'theme',
        'appearance',
      )
    ) {
      onChange.settings(savedSettings(state));
    }
  });
};
