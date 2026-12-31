import type { TableSort } from '../../../components/data/table/table';
import type { InsightsOperation } from '../../../fixtures/insights';

/** Stands in for the server's sort of the operations. */
export const sortOperations = (
  rows: readonly InsightsOperation[],
  sort: TableSort,
): InsightsOperation[] => {
  const key = sort.key as keyof InsightsOperation;
  const way = sort.direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = a[key];
    const right = b[key];
    return (
      way *
      (typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right)))
    );
  });
};
