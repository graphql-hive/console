import type { ApiaryData } from './types';

/**
 * What the host says about a field, as one line: its tag, then its annotation. Undefined when the
 * host says nothing about it.
 */
export const fieldNote = (
  { annotations, tags }: Pick<ApiaryData, 'annotations' | 'tags'>,
  coordinate: string,
) => {
  const note = [tags?.get(coordinate)?.label, annotations?.get(coordinate)?.value]
    .filter(Boolean)
    .join(' · ');
  return note === '' ? undefined : note;
};
