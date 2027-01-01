import type { AppSliceCreator } from '../../store/types';
import type { SettingsSlice } from './types';

export const createSettingsSlice: AppSliceCreator<SettingsSlice> = set => ({
  objectFieldInsertionMode: 'typename',
  setObjectFieldInsertionMode: objectFieldInsertionMode => set({ objectFieldInsertionMode }),
  toggleObjectFieldInsertionMode: () =>
    set(state => ({
      objectFieldInsertionMode: state.objectFieldInsertionMode === 'typename' ? 'bare' : 'typename',
    })),

  showFieldTypes: false,
  setShowFieldTypes: showFieldTypes => set({ showFieldTypes }),
  toggleShowFieldTypes: () => set(state => ({ showFieldTypes: !state.showFieldTypes })),

  openDocuments: 'list',
  setOpenDocuments: openDocuments => set({ openDocuments }),

  credentials: 'same-origin',
  timeoutSeconds: 10,
  useGetForQueries: false,
  subscriptionProtocol: 'ws',
  setRequestSettings: settings => set(settings),

  theme: 'hive',
  appearance: 'system',
  setThemeSettings: settings => set(settings),

  view: 'panel',
  setView: view => set({ view }),
  panelTab: 'schema',
  setPanelTab: panelTab => set({ panelTab }),
});
