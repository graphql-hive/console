import type { AppState } from '../store/types';

/**
 * Whether a run is answered from the schema: the person chose Mock, or the host says there is
 * nowhere to send to.
 */
export const isMock = (state: Pick<AppState, 'mock' | 'data'>): boolean =>
  state.mock || state.data.permissions?.liveDisabled === true;
