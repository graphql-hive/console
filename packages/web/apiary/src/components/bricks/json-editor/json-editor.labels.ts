const article = (word: string) => (/^[aeio]/.test(word) ? 'an' : 'a');

const show = (value: unknown) => (typeof value === 'string' ? `“${value}”` : JSON.stringify(value));

const list = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`;

export type JsonEditorLabels = {
  /** A problem from parsing, given what is wrong. */
  syntaxError: (detail: string) => string;
  invalidNumber: string;
  propertyNameExpected: string;
  valueExpected: string;
  colonExpected: string;
  commaExpected: string;
  closeBraceExpected: string;
  closeBracketExpected: string;
  textAfterValue: string;
  noComments: string;
  unterminatedString: string;
  invalidEscape: string;
  controlCharacter: string;
  trailingComma: string;
  /** For a single-quoted string. */
  useDoubleQuotes: string;
  unexpectedSymbol: (symbol: string) => string;
  notValidJson: string;
  /** A value that matches more than one form of a schema's `oneOf`. */
  matchesMoreThanOne: string;
  matchesNone: string;
  /** A value of the wrong type, given the schema's type names. */
  expectedTypes: (types: string[]) => string;
  /** A value outside a schema's `enum`. */
  useOneOf: (values: unknown[]) => string;
  /** A value other than a schema's `const`. */
  useValue: (value: unknown) => string;
  missingProperty: (name: string) => string;
  unknownProperty: (name: string | undefined) => string;
  notAllowed: string;
};

export const defaultJsonEditorLabels: JsonEditorLabels = {
  syntaxError: detail => `Syntax error: ${detail}`,
  invalidNumber: 'invalid number.',
  propertyNameExpected: 'expected a property name in double quotes.',
  valueExpected: 'expected a value.',
  colonExpected: 'expected “:”.',
  commaExpected: 'expected “,”.',
  closeBraceExpected: 'expected “}”.',
  closeBracketExpected: 'expected “]”.',
  textAfterValue: 'unexpected text after the value.',
  noComments: 'JSON has no comments.',
  unterminatedString: 'unterminated string.',
  invalidEscape: 'invalid escape in a string.',
  controlCharacter: 'control character in a string.',
  trailingComma: 'trailing comma.',
  useDoubleQuotes: 'use double quotes.',
  unexpectedSymbol: symbol => `unexpected “${symbol}”.`,
  notValidJson: 'not valid JSON.',
  matchesMoreThanOne: 'This matches more than one allowed form.',
  matchesNone: 'This matches no allowed form.',
  expectedTypes: types => `Expected ${list(types.map(type => `${article(type)} ${type}`))}.`,
  useOneOf: values => `Use ${list(values.map(show))}.`,
  useValue: value => `Use ${show(value)}.`,
  missingProperty: name => `Missing property “${name}”.`,
  unknownProperty: name => `Unknown property “${name}”.`,
  notAllowed: 'This is not allowed here.',
};
