export type ValuePath = (string | number)[];

/** A copy of `root` with the value at `path` replaced. In an object, undefined removes the key; in a list it leaves null. */
export const setAt = (root: unknown, path: ValuePath, value: unknown): unknown => {
  const [head, ...rest] = path;
  if (head === undefined) return value;

  if (typeof head === 'number') {
    const list = Array.isArray(root) ? [...(root as unknown[])] : [];
    list[head] = setAt(list[head], rest, value) ?? null;
    return list;
  }

  const record =
    typeof root === 'object' && root !== null && !Array.isArray(root)
      ? { ...(root as Record<string, unknown>) }
      : {};
  const next = setAt(record[head], rest, value);
  if (next === undefined) delete record[head];
  else record[head] = next;
  return record;
};

export const getAt = (root: unknown, path: ValuePath): unknown => {
  let current = root;
  for (const key of path) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<string | number, unknown>)[key];
  }
  return current;
};

/** Variables as the text the store keeps: nothing at all when no variable is set. */
export const variablesText = (values: unknown): string => {
  const empty = typeof values === 'object' && values !== null && Object.keys(values).length === 0;
  return empty ? '' : JSON.stringify(values, null, 2);
};
