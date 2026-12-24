import JSON5 from 'json5';

export type ParsedVariables =
  | { ok: true; value?: Record<string, unknown> }
  | { ok: false; message: string };

// JSON5, not JSON, to match the json5 highlighting the editors use.
const parseObject = (raw: string | undefined, name: string): ParsedVariables => {
  if (!raw?.trim()) return { ok: true };

  let value: unknown;
  try {
    value = JSON5.parse(raw);
  } catch {
    return { ok: false, message: `${name} are not valid JSON5` };
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, message: `${name} must be an object` };
  }
  return { ok: true, value: value as Record<string, unknown> };
};

export const parseVariables = (raw: string | undefined) => parseObject(raw, 'Variables');

export const parseExtensions = (raw: string | undefined) => parseObject(raw, 'Extensions');
