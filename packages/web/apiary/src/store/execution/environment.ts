/** Env variables as typed: one `name=value` per line. Blank lines and lines starting with `#` are skipped. */
export const parseEnvironment = (text: string): Record<string, string> => {
  const values: Record<string, string> = {};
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
  text.replace(PLACEHOLDER, (written, name: string) => values[name] ?? written);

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
