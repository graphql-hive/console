import { parseTree, printParseErrorCode, type Node, type ParseError } from 'jsonc-parser';
import type { Problem } from '../sdl-shared/diagnostics';
import { defaultJsonEditorLabels, type JsonEditorLabels } from './json-editor.labels';

export type ParsedJson = { value: unknown; root: Node } | { problem: Problem };

type ParseMessage =
  | 'invalidNumber'
  | 'propertyNameExpected'
  | 'valueExpected'
  | 'colonExpected'
  | 'commaExpected'
  | 'closeBraceExpected'
  | 'closeBracketExpected'
  | 'textAfterValue'
  | 'noComments'
  | 'unterminatedString'
  | 'invalidEscape'
  | 'controlCharacter';

// By name: jsonc-parser's codes are a const enum, which can't be imported here.
const MESSAGES: Partial<Record<string, ParseMessage>> = {
  InvalidNumberFormat: 'invalidNumber',
  PropertyNameExpected: 'propertyNameExpected',
  ValueExpected: 'valueExpected',
  ColonExpected: 'colonExpected',
  CommaExpected: 'commaExpected',
  CloseBraceExpected: 'closeBraceExpected',
  CloseBracketExpected: 'closeBracketExpected',
  EndOfFileExpected: 'textAfterValue',
  InvalidCommentToken: 'noComments',
  UnexpectedEndOfComment: 'noComments',
  UnexpectedEndOfString: 'unterminatedString',
  UnexpectedEndOfNumber: 'invalidNumber',
  InvalidUnicode: 'invalidEscape',
  InvalidEscapeCharacter: 'invalidEscape',
  InvalidCharacter: 'controlCharacter',
};

const syntaxProblem = (
  labels: JsonEditorLabels,
  message: string,
  from: number,
  to: number,
): ParsedJson => ({
  problem: {
    severity: 'error',
    message: labels.syntaxError(message),
    from,
    to,
  },
});

const describe = (
  text: string,
  { error, offset, length }: ParseError,
  labels: JsonEditorLabels,
) => {
  const code = printParseErrorCode(error);
  const before = text.slice(0, offset).trimEnd();
  const next = text.slice(offset).trimStart()[0] ?? '';
  if (before.endsWith(',') && '}]'.includes(next) && next) {
    return syntaxProblem(labels, labels.trailingComma, before.length - 1, before.length);
  }
  if (code === 'InvalidSymbol') {
    const symbol = text.slice(offset, offset + length);
    const message = symbol.startsWith("'")
      ? labels.useDoubleQuotes
      : labels.unexpectedSymbol(symbol);
    return syntaxProblem(labels, message, offset, offset + length);
  }
  const key = MESSAGES[code];
  const message = key === undefined ? labels.notValidJson : labels[key];
  // Something missing at the end underlines what it should follow.
  return length && next
    ? syntaxProblem(labels, message, offset, offset + length)
    : syntaxProblem(labels, message, Math.max(before.length - 1, 0), before.length);
};

/** Strict JSON, as `JSON.parse` has it, with offsets. Never throws. */
export const parseJson = (
  text: string,
  labels: JsonEditorLabels = defaultJsonEditorLabels,
): ParsedJson => {
  const errors: ParseError[] = [];
  const root = parseTree(text, errors, {
    disallowComments: true,
    allowTrailingComma: false,
  });
  // The rest follow from the first.
  const first = errors[0];
  if (first) return describe(text, first, labels);

  try {
    const value: unknown = JSON.parse(text);
    if (root) return { value, root };
  } catch {
    // Falls through: JSON.parse has the last word on what is valid.
  }
  return syntaxProblem(labels, labels.notValidJson, 0, text.length);
};
