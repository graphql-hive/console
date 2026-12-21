import { sql, type SqlValue } from './sql';

export type OperationTypeScopeInput = {
  /**
   * Target predicates for the subquery, unprefixed. The registry has no usage timestamp, so the
   * target is the only bound, and it is required: without it the subquery would span all targets.
   */
  scopeConditions: readonly SqlValue[];
  /** Operation types in any casing (`QUERY`, `mutation`); compared lowercased. */
  operationTypes: readonly string[];
  /** Table alias of the outer query; prefixes only the outer `hash`. */
  namespace?: string;
};

/**
 * Restricts an `operations_*` or `clients_*` query to the operations of the given types, via
 * `hash IN (SELECT hash FROM operation_collection_details ...)`. Shared by the analytics API and
 * the metric-alert worker so both scope identically.
 *
 * An empty type list matches nothing: the caller asked for a scope and no operation can be in
 * it, which differs from asking for no scope at all. An operation with no registry row matches
 * no type.
 */
export function buildOperationTypeScopeCondition(input: OperationTypeScopeInput): SqlValue {
  const { scopeConditions, operationTypes, namespace } = input;

  if (scopeConditions.length === 0) {
    throw new Error('An operation type scope requires a target condition.');
  }

  if (operationTypes.length === 0) {
    return sql`1 = 0`;
  }

  const columnPrefix = sql.raw(namespace ? `${namespace}.` : '');
  const kinds = operationTypes.map(type => type.toLowerCase());
  const conditions = [...scopeConditions, sql`operation_kind IN (${sql.array(kinds, 'String')})`];

  return sql`${columnPrefix}hash IN (SELECT hash FROM operation_collection_details PREWHERE ${sql.join(conditions, ' AND ')})`;
}
