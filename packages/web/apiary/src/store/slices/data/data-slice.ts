import { defaultLabels, mergeLabels } from '../../../labels/labels';
import type { AppSliceCreator } from '../../store/types';
import type { DataSlice } from './types';

export const createDataSlice: AppSliceCreator<DataSlice> = set => ({
  data: {},
  setData: data => set({ data }),
  labels: defaultLabels,
  setLabels: override => set({ labels: mergeLabels(override) }),
});
