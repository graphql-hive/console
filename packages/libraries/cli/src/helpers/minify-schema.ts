import { Lexer, Source, TokenKind } from 'graphql';

// `TokenKind.X` is a getter on the module namespace: reading it per token costs more than the
// minification itself, so read every kind once.
const {
  SOF,
  EOF,
  BANG,
  DOLLAR,
  AMP,
  PAREN_L,
  PAREN_R,
  DOT,
  SPREAD,
  COLON,
  EQUALS,
  AT,
  BRACKET_L,
  BRACKET_R,
  BRACE_L,
  PIPE,
  BRACE_R,
  STRING,
  BLOCK_STRING,
} = TokenKind;

/**
 * Minifies SDL like `stripIgnoredCharacters` and also trims the whitespace around descriptions,
 * in a single pass over the lexer's tokens: no AST is built, so a large schema costs little more
 * memory than its own text.
 *
 * Gives the same document as `stripIgnoredCharacters(print(trimDescriptions(parse(sdl))))`.
 * Only descriptions are trimmed: string values (default values, directive and argument values,
 * strings in lists and objects) are kept exactly as they are.
 *
 * A string is a value when it follows `:` or `=`, or when it is inside a list or object that
 * was opened in value position. Every other string in a type system document is a description.
 */
export function minifySchema(schema: string): string {
  const source = new Source(schema);
  const body = source.body;
  const lexer = new Lexer(source);

  // One entry per open `[` or `{`: whether it opened a list or object value.
  const valueBrackets: boolean[] = [];
  let previousKind: TokenKind = SOF;
  let minified = '';
  let wasLastAddedTokenNonPunctuator = false;

  while (lexer.advance().kind !== EOF) {
    const token = lexer.token;
    const kind = token.kind;
    const isNonPunctuator = !isPunctuatorTokenKind(kind);

    if (wasLastAddedTokenNonPunctuator && (isNonPunctuator || kind === SPREAD)) {
      minified += ' ';
    }

    const inValuePosition =
      previousKind === COLON ||
      previousKind === EQUALS ||
      valueBrackets[valueBrackets.length - 1] === true;

    switch (kind) {
      case BRACKET_L:
      case BRACE_L:
        valueBrackets.push(inValuePosition);
        minified += body.slice(token.start, token.end);
        break;
      case BRACKET_R:
      case BRACE_R:
        valueBrackets.pop();
        minified += body.slice(token.start, token.end);
        break;
      case BLOCK_STRING:
        minified += printBlockString(inValuePosition ? token.value : token.value.trim());
        break;
      case STRING: {
        const trimmed = inValuePosition ? token.value : token.value.trim();
        minified +=
          trimmed.length === token.value.length
            ? body.slice(token.start, token.end)
            : // The lexer rejects lone surrogates, so JSON's escaping is valid GraphQL.
              JSON.stringify(trimmed);
        break;
      }
      default:
        minified += body.slice(token.start, token.end);
    }

    wasLastAddedTokenNonPunctuator = isNonPunctuator;
    previousKind = kind;
  }

  return minified;
}

function isPunctuatorTokenKind(kind: TokenKind): boolean {
  return (
    kind === BANG ||
    kind === DOLLAR ||
    kind === AMP ||
    kind === PAREN_L ||
    kind === PAREN_R ||
    kind === DOT ||
    kind === SPREAD ||
    kind === COLON ||
    kind === EQUALS ||
    kind === AT ||
    kind === BRACKET_L ||
    kind === BRACKET_R ||
    kind === BRACE_L ||
    kind === PIPE ||
    kind === BRACE_R
  );
}

/**
 * Prints a block string as compactly as possible: `printBlockString(value, { minimize: true })`
 * from graphql-js, which `stripIgnoredCharacters` uses but graphql does not export.
 */
function printBlockString(value: string): string {
  const escapedValue = value.replace(/"""/g, '\\"""');
  const lines = escapedValue.split(/\r\n|[\n\r]/g);
  const forceLeadingNewLine =
    lines.length > 1 &&
    lines.slice(1).every(line => line.length === 0 || isWhiteSpace(line.charCodeAt(0)));
  const hasTrailingTripleQuotes = escapedValue.endsWith('\\"""');
  const hasTrailingQuote = value.endsWith('"') && !hasTrailingTripleQuotes;
  const hasTrailingSlash = value.endsWith('\\');
  const forceTrailingNewline = hasTrailingQuote || hasTrailingSlash;

  return (
    '"""' +
    (forceLeadingNewLine ? '\n' : '') +
    escapedValue +
    (forceTrailingNewline ? '\n' : '') +
    '"""'
  );
}

function isWhiteSpace(code: number): boolean {
  return code === 0x0009 || code === 0x0020;
}
