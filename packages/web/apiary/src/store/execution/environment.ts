/** Env variables as typed: one `name=value` per line. Blank lines and lines starting with `#` are skipped. */
export const parseEnvironment = (text: string): Record<string, string> => {
  // No prototype, so a line named `__proto__` is kept as a variable like any other.
  const values: Record<string, string> = Object.create(null);
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    const at = trimmed.indexOf('=');
    if (trimmed === '' || trimmed.startsWith('#') || at < 1) continue;
    values[trimmed.slice(0, at).trim()] = trimmed.slice(at + 1).trim();
  }
  return values;
};

const PLACEHOLDER = /\{\{\s*([A-Za-z_][\w.-]*)\s*\}\}/g;

/** Puts env variables in place of `{{name}}`. A name with no value is left as written. */
export const withEnvironment = (text: string, values: Record<string, string>) =>
  text.replace(PLACEHOLDER, (written, name: string) =>
    Object.hasOwn(values, name) ? values[name]! : written,
  );

/** The same for every string inside a value, such as the variables of an operation. */
export const withEnvironmentDeep = <T>(value: T, values: Record<string, string>): T => {
  if (typeof value === 'string') return withEnvironment(value, values) as T;
  if (Array.isArray(value)) return value.map(item => withEnvironmentDeep(item, values)) as T;
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, withEnvironmentDeep(inner, values)]),
    ) as T;
  }
  return value;
};

/**
 * Writes a set of values back into the text: a line whose value changed is rewritten, a name that
 * is gone loses its line, and a new name is added at the end. Comments and blank lines stay.
 */
export const mergeEnvironment = (text: string, values: Record<string, string>): string => {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const line of text === '' ? [] : text.split('\n')) {
    const trimmed = line.trim();
    const at = trimmed.indexOf('=');
    if (trimmed === '' || trimmed.startsWith('#') || at < 1) {
      lines.push(line);
      continue;
    }
    const name = trimmed.slice(0, at).trim();
    if (!Object.hasOwn(values, name)) continue;
    seen.add(name);
    lines.push(trimmed.slice(at + 1).trim() === values[name] ? line : `${name}=${values[name]}`);
  }
  for (const [name, value] of Object.entries(values)) {
    if (!seen.has(name)) lines.push(`${name}=${value}`);
  }
  return lines.join('\n');
};

/**
 * Writes back only what a script changed between `before` and `after`, so a line edited or added
 * while the script ran is kept.
 */
export const mergeEnvironmentChanges = (
  text: string,
  before: Record<string, string>,
  after: Record<string, string>,
): string => {
  const values = parseEnvironment(text);
  for (const name of Object.keys(before)) {
    if (!Object.hasOwn(after, name)) delete values[name];
  }
  for (const [name, value] of Object.entries(after)) {
    if (!Object.hasOwn(before, name) || before[name] !== value) values[name] = value;
  }
  return mergeEnvironment(text, values);
};
