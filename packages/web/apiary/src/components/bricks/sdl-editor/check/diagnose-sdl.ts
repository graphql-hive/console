import {
  GraphQLError,
  isTypeSystemDefinitionNode,
  isTypeSystemExtensionNode,
  Kind,
  KnownArgumentNamesRule,
  KnownDirectivesRule,
  KnownTypeNamesRule,
  LoneSchemaDefinitionRule,
  parse,
  PossibleTypeExtensionsRule,
  ProvidedRequiredArgumentsRule,
  specifiedScalarTypes,
  UniqueArgumentDefinitionNamesRule,
  UniqueArgumentNamesRule,
  UniqueDirectiveNamesRule,
  UniqueDirectivesPerLocationRule,
  UniqueEnumValueNamesRule,
  UniqueFieldDefinitionNamesRule,
  UniqueInputFieldNamesRule,
  UniqueOperationTypesRule,
  UniqueTypeNamesRule,
  visit,
  visitInParallel,
  type ASTNode,
  type ASTVisitor,
  type DefinitionNode,
  type DocumentNode,
  type ValidationContext,
} from 'graphql';
import type { Problem } from '../../sdl-shared/diagnostics';
import { lexTolerant } from '../../sdl-shared/scan-sdl';
import { defaultSdlEditorLabels, type SdlEditorLabels } from '../sdl-editor.labels';
import type { ContextIndex } from './context-index';

// Suggestions compare a name with every other, so only so many get one.
const MAX_SUGGESTIONS = 50;

// graphql-js keeps `validateSDL` to itself, so these are its SDL rules. It uses
// directive-only versions of the two argument rules, which is what these come
// to with no operations in the document.
const RULES = [
  LoneSchemaDefinitionRule,
  UniqueOperationTypesRule,
  UniqueTypeNamesRule,
  UniqueEnumValueNamesRule,
  UniqueFieldDefinitionNamesRule,
  UniqueArgumentDefinitionNamesRule,
  UniqueDirectiveNamesRule,
  KnownDirectivesRule,
  UniqueDirectivesPerLocationRule,
  KnownArgumentNamesRule,
  UniqueArgumentNamesRule,
  UniqueInputFieldNamesRule,
  ProvidedRequiredArgumentsRule,
] as unknown as ((context: ValidationContext) => ASTVisitor)[];

/** Only commas, whitespace and comments, which graphql-js rejects. */
const isBlank = (sdl: string) => /^(?:[\s,]|#[^\n\r]*)*$/.test(sdl);

/** Names that nothing defines: a service may be about to publish them. */
const isUnresolved = (message: string) =>
  /^Unknown (?:type|directive) |^Cannot extend type .* is not defined\./.test(message);

const TOKEN_WORDS: Record<string, string> = {
  Name: 'name',
  String: 'string',
  BlockString: 'block string',
  Int: 'number',
  Float: 'number',
};

/**
 * A problem whose message may still need words: `syntax` has only graphql-js's detail, and
 * `onlyTypeSystem` none yet. Plain data, so a worker can send it.
 */
export type SdlProblem = Problem & { says?: 'syntax' | 'onlyTypeSystem' };

/** graphql-js's message in the design's words: curly quotes, sentence case. */
const wording = (message: string): { text: string; syntax: boolean } => {
  const syntax = message.startsWith('Syntax Error: ');
  const text = syntax ? message.slice('Syntax Error: '.length) : message;
  const worded = text
    .split(/("[^"]*")/)
    .map((part, i) => {
      if (i % 2) return `“${part.slice(1, -1)}”`;
      if (!syntax) return part;
      const words = part
        .replace('<EOF>', 'the end of the text')
        .replace(/\b(Name|String|BlockString|Int|Float)\b/g, word => TOKEN_WORDS[word] ?? word);
      return i === 0 ? `${words.charAt(0).toLowerCase()}${words.slice(1)}` : words;
    })
    .join('');
  return { text: worded, syntax };
};

const worded = (message: string): Pick<SdlProblem, 'message' | 'says'> => {
  const { text, syntax } = wording(message);
  return syntax ? { message: text, says: 'syntax' } : { message: text };
};

/** From `from`, past any whitespace, to the end of that line. */
const restOfLine = (sdl: string, from: number) => {
  const start = from + (/^\s*/.exec(sdl.slice(from))?.[0].length ?? 0);
  const length = /^.*/.exec(sdl.slice(start))?.[0].trimEnd().length ?? 0;
  return { from: start, to: start + Math.max(length, 1) };
};

const syntaxRange = (sdl: string, message: string, at: number) => {
  let last = { from: 0, to: 1 };
  let lexed = 0;
  for (const { token, start, end } of lexTolerant(sdl)) {
    if (start > at) break;
    lexed = end;
    if ((token.kind as string) === 'Comment') continue;
    last = { from: start, to: end };
    if (start === at) return last;
  }

  // At the end of the text, the last token is underlined.
  if (message.includes('<EOF>')) return last;
  if (message.includes('Unterminated string')) return restOfLine(sdl, lexed);
  return { from: at, to: at + 1 };
};

const syntaxProblem = (sdl: string, error: GraphQLError): SdlProblem => ({
  severity: 'error',
  ...worded(error.message),
  ...syntaxRange(sdl, error.message, error.positions?.[0] ?? 0),
});

/** The part of a node to underline: its name, or its first token. */
const rangeOf = (node: ASTNode) => {
  if (!node.loc) return undefined;
  const name = 'name' in node ? node.name : undefined;
  if (node.kind === Kind.DIRECTIVE && node.name.loc) {
    return { from: node.loc.start, to: node.name.loc.end };
  }
  if (name && 'loc' in name && name.loc) {
    return { from: name.loc.start, to: name.loc.end };
  }
  const { start, end } = node.kind === Kind.NAME ? node.loc : node.loc.startToken;
  return { from: start, to: end };
};

const problemFor = (error: GraphQLError): SdlProblem | undefined => {
  // Where a name is repeated, the last one is the one to change.
  const range = error.nodes?.map(rangeOf).findLast(found => found !== undefined);
  if (!range) return undefined;
  return {
    severity: isUnresolved(error.message) ? 'warning' : 'error',
    ...worded(error.message),
    ...range,
  };
};

/** The same visitor, with a plain message once there are many unknown names. */
const limitSuggestions = (
  visitor: ASTVisitor,
  isKnown: (name: string) => boolean,
  report: (node: ASTNode, name: string) => void,
): ASTVisitor => {
  let suggested = 0;
  return Object.fromEntries(
    Object.entries(visitor as Record<string, unknown>).map(([key, enter]) => [
      key,
      (node: ASTNode & { name: { value: string } }, ...rest: unknown[]) => {
        if (!isKnown(node.name.value) && ++suggested > MAX_SUGGESTIONS) {
          report(node, node.name.value);
        } else {
          (enter as (...args: unknown[]) => void)(node, ...rest);
        }
      },
    ]),
  );
};

const isSdl = (node: DefinitionNode) =>
  isTypeSystemDefinitionNode(node) || isTypeSystemExtensionNode(node);

/** What diagnoseSdl finds, before the words a host may change. */
export const findSdlProblems = (sdl: string, context?: ContextIndex): SdlProblem[] => {
  if (isBlank(sdl)) return [];

  let ast: DocumentNode;
  try {
    ast = parse(sdl);
  } catch (error) {
    if (error instanceof GraphQLError) return [syntaxProblem(sdl, error)];
    throw error;
  }

  const problems: SdlProblem[] = [];
  const add = (problem: SdlProblem | undefined) => {
    if (problem) problems.push(problem);
  };

  const definitions = ast.definitions.filter(node => {
    if (isSdl(node)) return true;
    const range = rangeOf({ ...node, name: undefined } as ASTNode);
    add(
      range && {
        severity: 'error',
        message: '',
        says: 'onlyTypeSystem',
        ...range,
      },
    );
    return false;
  });
  const own: DocumentNode = { ...ast, definitions };
  // The rules read what is defined from here, and only walk `own`. Its own
  // definitions come last, so they win over the context's.
  const all: DocumentNode = {
    ...ast,
    definitions: [...(context?.definitions ?? []), ...definitions],
  };

  const reportError = (error: GraphQLError) => {
    // With a context that did not parse, no telling what is defined.
    if (context?.parsed === false && isUnresolved(error.message)) return;
    add(problemFor(error));
  };
  const nothing = () => undefined;
  // What the SDL rules use of graphql-js's SDLValidationContext, and what the
  // two argument rules look up for operations.
  const rules = {
    getSchema: nothing,
    getDocument: () => all,
    getArgument: nothing,
    getFieldDef: nothing,
    getParentType: nothing,
    reportError,
  } as unknown as ValidationContext;

  const types = new Set(specifiedScalarTypes.map(type => type.name));
  const defined = new Set<string>();
  for (const node of all.definitions) {
    if (
      isTypeSystemDefinitionNode(node) &&
      node.kind !== Kind.SCHEMA_DEFINITION &&
      node.kind !== Kind.DIRECTIVE_DEFINITION
    ) {
      defined.add(node.name.value);
      types.add(node.name.value);
    }
  }

  const visitors = RULES.map(rule => rule(rules));
  visitors.push(
    limitSuggestions(
      KnownTypeNamesRule(rules),
      name => types.has(name),
      (nodes, name) => {
        reportError(new GraphQLError(`Unknown type "${name}".`, { nodes }));
      },
    ),
    limitSuggestions(
      PossibleTypeExtensionsRule(rules as never),
      name => defined.has(name),
      (nodes, name) => {
        reportError(
          new GraphQLError(`Cannot extend type "${name}" because it is not defined.`, { nodes }),
        );
      },
    ),
  );
  visit(own, visitInParallel(visitors));

  return problems.sort((a, b) => a.from - b.from);
};

/** Problems as findSdlProblems leaves them, with every message in words. */
export const wordSdlProblems = (
  problems: readonly SdlProblem[],
  labels: SdlEditorLabels,
): Problem[] =>
  problems.map(({ says, ...problem }) =>
    says === 'syntax'
      ? { ...problem, message: labels.syntaxError(problem.message) }
      : says === 'onlyTypeSystem'
        ? { ...problem, message: labels.onlyTypeSystem }
        : problem,
  );

/**
 * Problems in an SDL document, in order. With a context, names it defines count
 * as defined. Never throws.
 */
export const diagnoseSdl = (
  sdl: string,
  context?: ContextIndex,
  labels: SdlEditorLabels = defaultSdlEditorLabels,
): Problem[] => wordSdlProblems(findSdlProblems(sdl, context), labels);
