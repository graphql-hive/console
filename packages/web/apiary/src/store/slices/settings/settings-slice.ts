import type { AppSliceCreator } from '../../store/types';
import type { RequestSettings, SettingsSlice, ThemeSettings } from './types';

/** What every setting a person can save starts at, before the host's and their own values. */
export const settingsDefaults = {
  objectFieldInsertionMode: 'typename',
  showFieldTypes: false,
  openDocuments: 'list',
  credentials: 'same-origin',
  timeoutSeconds: 10,
  useGetForQueries: false,
  subscriptionProtocol: 'ws',
  theme: 'hive',
  appearance: 'system',
} satisfies Pick<SettingsSlice, 'objectFieldInsertionMode' | 'showFieldTypes' | 'openDocuments'> &
  RequestSettings &
  ThemeSettings;

export const createSettingsSlice: AppSliceCreator<SettingsSlice> = set => ({
  ...settingsDefaults,
  setObjectFieldInsertionMode: objectFieldInsertionMode => set({ objectFieldInsertionMode }),
  toggleObjectFieldInsertionMode: () =>
    set(state => ({
      objectFieldInsertionMode: state.objectFieldInsertionMode === 'typename' ? 'bare' : 'typename',
    })),

  setShowFieldTypes: showFieldTypes => set({ showFieldTypes }),
  toggleShowFieldTypes: () => set(state => ({ showFieldTypes: !state.showFieldTypes })),

  setOpenDocuments: openDocuments => set({ openDocuments }),

  setRequestSettings: settings => set(settings),

  setThemeSettings: settings => set(settings),

  view: 'panel',
  setView: view => set({ view }),
  panelTab: 'schema',
  setPanelTab: panelTab => set({ panelTab }),
});
