import type { ApiaryProviderProps } from '@graphql-hive/apiary/state';

/** What the runner's own Apiary store is made from: where it sends, what it starts with, its copy. */
export type RunApiary = Pick<
  ApiaryProviderProps,
  'connection' | 'defaults' | 'data' | 'labels' | 'setup' | 'notify'
>;
