import JSON5 from 'json5';

export type ParsedVariables =
  | { ok: true; value?: Record<string, unknown> }
  | { ok: false; message: string };

// JSON5, not JSON, to match the json5 highlighting the editors use.
const parseObject = (raw: string | undefined, message: string): ParsedVariables => {
  if (!raw?.trim()) return { ok: true };

  try {
    return { ok: true, value: JSON5.parse<Record<string, unknown>>(raw) };
  } catch {
    return { ok: false, message };
  }
};

export const parseVariables = (raw: string | undefined) =>
  parseObject(raw, 'Variables are not valid JSON5');

export const parseExtensions = (raw: string | undefined) =>
  parseObject(raw, 'Extensions are not valid JSON5');
