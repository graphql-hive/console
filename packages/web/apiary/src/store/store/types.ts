import type { StateCreator } from 'zustand/vanilla';
import type { PreflightRunner } from '../execution/preflight';
import type { DataSlice } from '../slices/data/types';
import type { DocumentSlice } from '../slices/document/types';
import type { ExecutionSlice } from '../slices/execution/types';
import type { SchemaSlice } from '../slices/schema/types';
import type { SettingsSlice } from '../slices/settings/types';
import type { CreateTransportOptions, Transport } from '../transport/types';

export type TransportAccess = {
  /**
   * Transport for the current connection, rebuilt per call so endpoint and
   * header edits apply without recreating the store. Overrides let a single
   * operation target a different connection than the rest of the store.
   */
  getTransport: (
    overrides?: Partial<CreateTransportOptions>,
  ) => Transport /** Runs a preflight script. A Worker in the browser; a test hands in its own. */;
  runPreflightScript: PreflightRunner;
  /**
   * Stops everything the store has running: a run, a subscription, a preflight script and an
   * introspection. For when the provider that made the store leaves the page.
   */
  dispose: () => void;
};

export type AppState = DataSlice &
  DocumentSlice &
  ExecutionSlice &
  SchemaSlice &
  SettingsSlice &
  TransportAccess;

export type AppSliceCreator<Slice> = StateCreator<AppState, [], [], Slice>;
