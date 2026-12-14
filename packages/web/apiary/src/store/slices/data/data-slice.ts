import type { AppSliceCreator } from '../../store/types';
import type { DataSlice } from './types';

export const createDataSlice: AppSliceCreator<DataSlice> = set => ({
  data: {},
  setData: data => set({ data }),
});
