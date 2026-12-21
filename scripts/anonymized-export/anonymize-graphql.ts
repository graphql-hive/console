#!/usr/bin/env node
/**
 * Stable, keyed anonymization of a federated graph: supergraph, subgraphs, operations, and
 * variables.
 *
 * Every name is replaced by `prefix + keyed-hash(kind, name)`. The hash depends only on the key,
 * on the kind of name (type, field, argument, ...), and on the name itself. It never depends on
 * the parent type or on the document being processed. As a result:
 *
 * - a field gets the same name in the supergraph, in every subgraph, in operations, and in query
 *   plan fetches, so anonymized subgraphs compose into the anonymized supergraph,
 * - interface fields stay compatible with the fields that implement them,
 * - an operation can be anonymized later without loading the schema,
 * - usage coordinates map part by part: `User.email` -> `T_x.f_y`.
 *
 * Trade-off: equal names stay equal. You can see that a field such as `f_abc` appears on most
 * types (and guess it is `id`), but the names themselves cannot be recovered without the key.
 *
 * Usage:
 *   pnpm tsx scripts/anonymized-export/anonymize-graphql.ts keygen > anon.key
 *   pnpm tsx scripts/anonymized-export/anonymize-graphql.ts supergraph --key-file anon.key supergraph.graphql
 *   pnpm tsx scripts/anonymized-export/anonymize-graphql.ts subgraph   --key-file anon.key --name products [--url URL] products.graphql
 *   pnpm tsx scripts/anonymized-export/anonymize-graphql.ts operation  --key-file anon.key operation.graphql \
 *     [--variables variables.json --schema supergraph.graphql]   (prints { query, variables } as JSON)
 *   pnpm tsx scripts/anonymized-export/anonymize-graphql.ts name       --key-file anon.key <kind> <name>
 *   pnpm tsx scripts/anonymized-export/anonymize-graphql.ts coordinate --key-file anon.key --schema schema.graphql Type.field[.argument][!]
 *
 * Library:
 *   import { createAnonymizer } from './anonymize-graphql';
 *   const anon = createAnonymizer({ key: process.env.HIVE_ANON_KEY! });
 *   anon.supergraph(sdl); anon.subgraph({ name, url, sdl }); anon.schema(sdl);
 *   anon.operation(body, { compact: true }); anon.name('operation', name);
 *   anon.coordinates(schemaSdl)('Query.user.id!'); anon.id(operationHash);
 *
 * The key is a secret: 256 bits from the OS random source, read from `--key-file` or the
 * HIVE_ANON_KEY environment variable (never from argv, where it would show up in `ps` and shell
 * history). Without the key the output cannot be reproduced, and names cannot be recovered with
 * a dictionary attack. With the key they can, so treat it like a password. This is the same model
 * as `hive_router anonymize`.
 *
 * Options:
 *   --keep-numbers   keep numeric literals and default values instead of hashing them
 */
import { createHmac, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  buildASTSchema,
  getNullableType,
  isEnumType,
  isInputObjectType,
  isListType,
  isScalarType,
  Kind,
  parse,
  parseType,
  print,
  stripIgnoredCharacters,
  typeFromAST,
  type ArgumentNode,
  type ConstDirectiveNode,
  type DefinitionNode,
  type DirectiveNode,
  type DocumentNode,
  type FieldDefinitionNode,
  type GraphQLInputType,
  type GraphQLSchema,
  type InputValueDefinitionNode,
  type NameNode,
  type SelectionNode,
  type SelectionSetNode,
  type StringValueNode,
  type TypeNode,
  type ValueNode,
} from 'graphql';

const PREFIX = {
  type: 'T_',
  field: 'f_',
  input: 'a_', // arguments and input object fields share one namespace (see `@listSize` paths)
  enum: 'E_',
  directive: 'd_',
  operation: 'Op_',
  fragment: 'Fr_',
  variable: 'v_',
  context: 'ctx', // composition requires alphanumeric context names
  link: 'spec', // used as a @link namespace, so no underscore before the `__` separator
  string: 'str_',
  id: 'id_', // opaque identifiers: operation hashes, target/version ids, client names
} as const;

export type NameKind = keyof typeof PREFIX | 'subgraph';

const KINDS = new Set<string>([...Object.keys(PREFIX), 'subgraph']);
/** Unbounded value spaces: not cached or collision-checked, so bulk exports don't grow memory. */
const UNCACHED_KINDS = new Set<NameKind>(['string', 'id']);

const BUILTIN_SCALARS = new Set(['String', 'Int', 'Float', 'Boolean', 'ID']);
const ROOT_TYPES = new Set(['Query', 'Mutation', 'Subscription']);
const BUILTIN_DIRECTIVES = new Set([
  'skip',
  'include',
  'deprecated',
  'specifiedBy',
  'oneOf',
  'defer',
  'stream',
]);
/** Federation types a subgraph library adds. They keep their names. */
const FEDERATION_INTERNAL_TYPES = new Set(['_Any', '_Entity', '_Service', '_FieldSet', 'FieldSet']);
/** Federation types whose definition is copied verbatim. `_Entity` is not here: its members are user types. */
const FEDERATION_VERBATIM_TYPES = new Set(['_Any', '_Service', '_FieldSet', 'FieldSet']);
/** Federation v1 subgraphs use these directives without `@link`. */
const FEDERATION_V1_DIRECTIVES = new Set([
  'key',
  'requires',
  'provides',
  'external',
  'extends',
  'tag',
  'inaccessible',
  'shareable',
  'override',
]);
const KNOWN_SPEC_HOST = 'specs.apollo.dev';

const BASE32 = 'abcdefghijklmnopqrstuvwxyz234567';
const HASH_LENGTH = 13; // 65 bits

function base32(bytes: Uint8Array, length: number): string {
  let out = '';
  let bits = 0;
  let value = 0;
  for (const byte of bytes) {
    value = ((value << 8) | byte) & 0x1fff;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
      if (out.length === length) return out;
    }
  }
  return out;
}

/**
 * Letters only (`a`-`p`, one per nibble). Composition derives the `join__Graph` value with
 * `constantCase`, which can insert underscores at letter/digit boundaries. Subgraph names must
 * therefore contain no digits, so that the graph id is exactly `name.toUpperCase()`.
 */
function letters(bytes: Uint8Array, length: number): string {
  let out = '';
  for (const byte of bytes) {
    out += String.fromCharCode(97 + (byte >> 4), 97 + (byte & 15));
    if (out.length >= length) return out.slice(0, length);
  }
  return out;
}

export function generateKey(): string {
  return randomBytes(32).toString('hex');
}

function parseKey(key: string): Buffer {
  const hex = String(key).trim();
  if (!/^[0-9a-f]{64}$/i.test(hex)) {
    throw new Error('The key has to be 64 hex characters (256 bits); generate one with `keygen`.');
  }
  return Buffer.from(hex, 'hex');
}

export interface AnonymizerOptions {
  /** 64 hex characters (256 bits), e.g. from `generateKey()`. Keep it secret. */
  key: string;
  /** Keep numeric literals and default values instead of hashing them. */
  keepNumbers?: boolean;
}

export type Anonymizer = ReturnType<typeof createAnonymizer>;

export function createAnonymizer({ key, keepNumbers = false }: AnonymizerOptions) {
  const secret = parseKey(key);
  const cache = new Map<string, string>();
  const reverse = new Map<string, string>();

  const digest = (kind: string, input: string) =>
    createHmac('sha256', secret).update(kind).update('\0').update(input).digest();

  /** Deterministic name for `input` within the namespace `kind`. */
  function name(kind: NameKind, input: string): string {
    if (!KINDS.has(kind)) throw new Error(`Unknown kind "${kind}"`);
    if (UNCACHED_KINDS.has(kind)) {
      return PREFIX[kind as 'string' | 'id'] + base32(digest(kind, input), 26); // 130 bits
    }
    const cacheKey = `${kind}\0${input}`;
    const cached = cache.get(cacheKey);
    if (cached !== undefined) return cached;
    const out =
      kind === 'subgraph'
        ? `subgraph_${letters(digest(kind, input), 16)}`
        : PREFIX[kind] + base32(digest(kind, input), HASH_LENGTH);
    // Never resolve a collision with a counter: that would depend on processing order.
    const reverseKey = `${kind}\0${out}`;
    const previous = reverse.get(reverseKey);
    if (previous !== undefined && previous !== input) {
      throw new Error(`Hash collision in the ${kind} namespace: "${previous}" and "${input}"`);
    }
    reverse.set(reverseKey, input);
    cache.set(cacheKey, out);
    return out;
  }

  // `0` and `""` are kept: they carry no information, and they are what Hive's operation
  // normalization (`normalizeOperation`) writes for every literal in stored bodies.
  function int(raw: string): string {
    if (keepNumbers || raw === '0') return raw;
    const sign = raw.startsWith('-') ? '-' : '';
    const value = digest('int', raw).readUInt32BE(0) % 1_000_000_000;
    return value === 0 ? '0' : sign + value;
  }

  function float(raw: string): string {
    if (keepNumbers || Number(raw) === 0) return raw;
    const sign = raw.startsWith('-') ? '-' : '';
    const bytes = digest('float', raw);
    return `${sign}${bytes.readUInt32BE(0) % 1_000_000}.${bytes.readUInt16BE(4) % 1000}`;
  }

  const string = (value: string) => (value === '' ? '' : name('string', value));
  const url = (value: string) =>
    `https://${base32(digest('url', value), HASH_LENGTH)}.invalid/graphql`;
  const subgraphName = (value: string) => name('subgraph', value);
  /** The `join__Graph` value composition derives from an anonymized subgraph name. */
  const graphId = (value: string) => subgraphName(value).toUpperCase();

  const names: Names = { name, int, float, string, url, subgraphName, graphId };

  /**
   * Usage coordinates (`operation_collection.coordinates`, `coordinates_daily`):
   * `Type`, `Type.field`, `Type.field.arg`, `Enum.VALUE`, `Input.field`, each optionally with
   * a trailing `!` (a non-null value was provided). The second part is a field, an enum value or
   * an input field depending on the kind of type, so this needs the schema the coordinates
   * belong to (supergraph, public API schema or monolith schema). Types missing from the schema
   * (e.g. removed since) are treated as object types.
   */
  function coordinates(schemaSdl: string): (coordinate: string) => string {
    const kinds = new Map<string, 'enum' | 'input'>();
    for (const def of parse(schemaSdl, { noLocation: true }).definitions) {
      if (def.kind === Kind.ENUM_TYPE_DEFINITION || def.kind === Kind.ENUM_TYPE_EXTENSION) {
        kinds.set(def.name.value, 'enum');
      } else if (
        def.kind === Kind.INPUT_OBJECT_TYPE_DEFINITION ||
        def.kind === Kind.INPUT_OBJECT_TYPE_EXTENSION
      ) {
        kinds.set(def.name.value, 'input');
      }
    }
    const ctx = createContext(names, { kind: Kind.DOCUMENT, definitions: [] });
    return coordinate => {
      const bang = coordinate.endsWith('!') ? '!' : '';
      const [type, member, argument, ...rest] = (bang ? coordinate.slice(0, -1) : coordinate).split(
        '.',
      );
      if (!type || rest.length || (argument && kinds.has(type))) {
        throw new Error(`Invalid schema coordinate "${coordinate}"`);
      }
      const parts = [ctx.typeName(type)];
      if (member) {
        const kind = kinds.get(type);
        parts.push(kind ? name(kind, member) : ctx.fieldName(member));
      }
      if (argument) parts.push(name('input', argument));
      return parts.join('.') + bang;
    };
  }

  return {
    ...names,
    coordinates,
    /** Opaque identifiers (operation hashes, ids, client names); keyed, so joins still work. */
    id: (value: string | number) => name('id', String(value)),
    /** A supergraph SDL (requires `join__Graph`). */
    supergraph(sdl: string): string {
      const doc = parse(sdl, { noLocation: true });
      const ctx = createContext(names, doc);
      if (!ctx.joinGraphEnum) throw new Error('No join__Graph enum found; is this a supergraph?');
      return print(transformTypeSystem(doc, ctx));
    },
    /**
     * Any type system document that is neither a supergraph nor a named subgraph: the public
     * API schema of a federated project, or the schema of a single/monolith project.
     */
    schema(sdl: string): string {
      const doc = parse(sdl, { noLocation: true });
      return print(transformTypeSystem(doc, createContext(names, doc)));
    },
    subgraph(input: { name: string; url?: string; sdl: string }) {
      const doc = parse(input.sdl, { noLocation: true });
      const ctx = createContext(names, doc);
      return {
        name: subgraphName(input.name),
        url: input.url === undefined ? undefined : url(input.url),
        sdl: print(transformTypeSystem(doc, ctx)),
      };
    },
    /**
     * Any executable document: client operations, persisted documents, and query plan fetches
     * sent to subgraphs. `compact` minifies like stored operation bodies.
     */
    operation(source: string, options: { compact?: boolean } = {}): string {
      const doc = parse(source, { noLocation: true });
      const printed = print(transformExecutable(doc, createContext(names, doc)));
      return options.compact ? stripIgnoredCharacters(printed) : printed;
    },
    /**
     * Variables need the original (non-anonymized) schema to know which JSON strings are enum
     * values and which are free-form strings. Pass a built `GraphQLSchema` when anonymizing many
     * requests against the same version.
     */
    variables(
      variables: Record<string, unknown>,
      source: string,
      schema: string | GraphQLSchema,
    ): Record<string, unknown> {
      return anonymizeVariables(names, variables, source, schema);
    },
  };
}

/** The naming primitives the AST transforms need. */
interface Names {
  name(kind: NameKind, input: string): string;
  int(raw: string): string;
  float(raw: string): string;
  string(value: string): string;
  url(value: string): string;
  subgraphName(value: string): string;
  graphId(value: string): string;
}

// ---------------------------------------------------------------------------------------------
// @link resolution

interface Link {
  host: string;
  name: string | null;
  version: string | null;
  url: string;
  namespace: string | null;
  /** local name -> spec element name, `@`-prefixed for directives */
  imports: Map<string, string>;
  known: boolean;
}

interface Resolved {
  link: Link | null;
  spec: string | null;
  element: string;
  local: 'import' | 'namespace' | 'self';
}

function argumentMap(node: { readonly arguments?: ReadonlyArray<ArgumentNode> }) {
  return new Map((node.arguments ?? []).map(arg => [arg.name.value, arg.value]));
}

function parseLinkUrl(raw: string) {
  const url = new URL(raw);
  const parts = url.pathname.split('/').filter(Boolean);
  const last = parts.at(-1);
  const version = last && /^v\d+\.\d+$/.test(last) ? (parts.pop() ?? null) : null;
  return { host: url.host, name: parts.at(-1) ?? null, version };
}

function collectLinks(doc: DocumentNode): Link[] {
  const links: Link[] = [];
  for (const def of doc.definitions) {
    if (def.kind !== Kind.SCHEMA_DEFINITION && def.kind !== Kind.SCHEMA_EXTENSION) continue;
    for (const directive of def.directives ?? []) {
      if (directive.name.value === 'core') {
        throw new Error('Supergraphs using @core (Federation 1 supergraphs) are not supported.');
      }
      if (directive.name.value !== 'link') continue;
      const args = argumentMap(directive);
      const urlNode = args.get('url');
      if (urlNode?.kind !== Kind.STRING) continue;
      const info = parseLinkUrl(urlNode.value);
      const as = args.get('as');
      const imports = new Map<string, string>();
      const importList = args.get('import');
      for (const item of importList?.kind === Kind.LIST ? importList.values : []) {
        if (item.kind === Kind.STRING) {
          imports.set(item.value, item.value);
        } else if (item.kind === Kind.OBJECT) {
          const fields = new Map(
            item.fields.map(f => [f.name.value, f.value.kind === Kind.STRING ? f.value.value : '']),
          );
          const elementName = fields.get('name');
          if (elementName) imports.set(fields.get('as') ?? elementName, elementName);
        }
      }
      links.push({
        ...info,
        url: urlNode.value,
        namespace: as?.kind === Kind.STRING ? as.value : info.name,
        imports,
        known: info.host === KNOWN_SPEC_HOST,
      });
    }
  }
  return links;
}

type Context = ReturnType<typeof createContext>;

/**
 * Per-document state: which names belong to which `@link`ed spec, and (for supergraphs) the
 * `join__Graph` mapping.
 */
function createContext(anon: Names, doc: DocumentNode) {
  const links = collectLinks(doc);
  // Without a federation `@link`, federation directives are used by their bare names (Federation 1).
  const federationV1 = !links.some(link => link.known && link.name === 'federation');

  function resolve(local: string, isDirective: boolean): Resolved | null {
    const importKey = isDirective ? `@${local}` : local;
    for (const link of links) {
      const element = link.imports.get(importKey);
      if (element !== undefined) {
        return { link, spec: link.name, element: element.replace(/^@/, ''), local: 'import' };
      }
    }
    for (const link of links) {
      if (link.namespace === null) continue;
      if (isDirective && local === link.namespace) {
        return { link, spec: link.name, element: link.namespace, local: 'self' };
      }
      if (local.startsWith(`${link.namespace}__`)) {
        return {
          link,
          spec: link.name,
          element: local.slice(link.namespace.length + 2),
          local: 'namespace',
        };
      }
    }
    if (isDirective && local === 'link') {
      return { link: null, spec: 'link', element: 'link', local: 'self' };
    }
    if (!isDirective && local.startsWith('link__')) {
      return { link: null, spec: 'link', element: local.slice(6), local: 'namespace' };
    }
    if (isDirective && federationV1 && FEDERATION_V1_DIRECTIVES.has(local)) {
      return { link: null, spec: 'federation', element: local, local: 'self' };
    }
    return null;
  }

  const isKnown = (resolved: Resolved | null): resolved is Resolved =>
    resolved !== null && (resolved.link === null || resolved.link.known);

  /** Names that belong to a custom (non-Apollo) `@link`ed spec. */
  function customSpecName(resolved: Resolved, local: string, kind: 'type' | 'directive'): string {
    switch (resolved.local) {
      case 'import':
        return anon.name(kind, local);
      case 'self':
        return anon.name('link', local);
      case 'namespace':
        return `${anon.name('link', resolved.link?.namespace ?? '')}__${anon.name(kind, resolved.element)}`;
    }
  }

  function typeName(local: string): string {
    if (BUILTIN_SCALARS.has(local) || ROOT_TYPES.has(local)) return local;
    if (FEDERATION_INTERNAL_TYPES.has(local) || local.startsWith('__')) return local;
    const resolved = resolve(local, false);
    if (resolved === null) return anon.name('type', local);
    return isKnown(resolved) ? local : customSpecName(resolved, local, 'type');
  }

  function directiveName(local: string): string {
    if (BUILTIN_DIRECTIVES.has(local)) return local;
    const resolved = resolve(local, true);
    if (resolved === null) return anon.name('directive', local);
    return isKnown(resolved) ? local : customSpecName(resolved, local, 'directive');
  }

  function fieldName(local: string): string {
    if (local.startsWith('__') || local === '_entities' || local === '_service') return local;
    return anon.name('field', local);
  }

  // join__Graph: enum value -> subgraph name
  let joinGraphEnum: string | null = null;
  const graphNames = new Map<string, string>();
  for (const def of doc.definitions) {
    if (def.kind !== Kind.ENUM_TYPE_DEFINITION) continue;
    const resolved = resolve(def.name.value, false);
    if (!isKnown(resolved) || resolved.spec !== 'join' || resolved.element !== 'Graph') continue;
    joinGraphEnum = def.name.value;
    for (const value of def.values ?? []) {
      const graph = value.directives?.find(d => {
        const r = resolve(d.name.value, true);
        return r?.spec === 'join' && r.element === 'graph';
      });
      const graphName = graph && argumentMap(graph).get('name');
      if (graphName?.kind !== Kind.STRING) {
        throw new Error(`join__Graph value ${value.name.value} has no @join__graph(name:)`);
      }
      graphNames.set(value.name.value, graphName.value);
    }
  }

  return {
    anon,
    links,
    resolve,
    isKnown,
    typeName,
    directiveName,
    fieldName,
    joinGraphEnum,
    graphNames,
    graphValue(value: string): string {
      const subgraph = graphNames.get(value);
      if (subgraph === undefined) throw new Error(`Unknown join__Graph value ${value}`);
      return anon.graphId(subgraph);
    },
  };
}

// ---------------------------------------------------------------------------------------------
// AST helpers

const nameNode = (value: string): NameNode => ({ kind: Kind.NAME, value });
const stringNode = (value: string): StringValueNode => ({ kind: Kind.STRING, value });

function typeRef<T extends TypeNode>(node: T, ctx: Context): T;
function typeRef(node: TypeNode, ctx: Context): TypeNode {
  switch (node.kind) {
    case Kind.NAMED_TYPE:
      return { ...node, name: nameNode(ctx.typeName(node.name.value)) };
    case Kind.LIST_TYPE:
      return { ...node, type: typeRef(node.type, ctx) };
    case Kind.NON_NULL_TYPE:
      return { ...node, type: typeRef(node.type, ctx) };
  }
}

/** Literal values: names are mapped, strings and numbers are hashed. */
function value<T extends ValueNode | undefined>(node: T, ctx: Context): T;
function value(node: ValueNode | undefined, ctx: Context): ValueNode | undefined {
  if (!node) return node;
  const { anon } = ctx;
  switch (node.kind) {
    case Kind.STRING:
      return stringNode(anon.string(node.value));
    case Kind.INT:
      return { kind: Kind.INT, value: anon.int(node.value) };
    case Kind.FLOAT:
      return { kind: Kind.FLOAT, value: anon.float(node.value) };
    case Kind.ENUM:
      return { kind: Kind.ENUM, value: anon.name('enum', node.value) };
    case Kind.VARIABLE:
      return { ...node, name: nameNode(anon.name('variable', node.name.value)) };
    case Kind.LIST:
      return { ...node, values: node.values.map(v => value(v, ctx)) };
    case Kind.OBJECT:
      return {
        ...node,
        fields: node.fields.map(f => ({
          ...f,
          name: nameNode(anon.name('input', f.name.value)),
          value: value(f.value, ctx),
        })),
      };
    default:
      return node; // boolean, null
  }
}

function mapString(node: ValueNode, fn: (value: string) => string): ValueNode {
  return node.kind === Kind.STRING ? stringNode(fn(node.value)) : node;
}

function mapList(node: ValueNode, fn: (node: ValueNode) => ValueNode): ValueNode {
  if (node.kind === Kind.LIST) return { ...node, values: node.values.map(v => mapList(v, fn)) };
  return fn(node);
}

// ---------------------------------------------------------------------------------------------
// Selection sets (operations and field sets embedded in directive arguments)

function selectionSet<T extends SelectionSetNode | undefined>(node: T, ctx: Context): T;
function selectionSet(
  node: SelectionSetNode | undefined,
  ctx: Context,
): SelectionSetNode | undefined {
  return node && { ...node, selections: node.selections.map(s => selection(s, ctx)) };
}

function selection(node: SelectionNode, ctx: Context): SelectionNode {
  const { anon } = ctx;
  switch (node.kind) {
    case Kind.FIELD: {
      const field = node.name.value;
      // Aliases share the field namespace: field merging compares aliases with field names.
      const alias = node.alias && nameNode(anon.name('field', node.alias.value));
      if (field === '__schema' || field === '_service') return { ...node, alias };
      if (field === '__type') {
        return {
          ...node,
          alias,
          arguments: node.arguments?.map(arg => ({
            ...arg,
            value:
              arg.name.value === 'name'
                ? mapString(arg.value, ctx.typeName)
                : value(arg.value, ctx),
          })),
        };
      }
      const keepArgumentNames = field === '_entities';
      return {
        ...node,
        alias,
        name: nameNode(ctx.fieldName(field)),
        arguments: node.arguments?.map(arg => ({
          ...arg,
          name: keepArgumentNames ? arg.name : nameNode(anon.name('input', arg.name.value)),
          value: value(arg.value, ctx),
        })),
        directives: directives(node.directives, ctx),
        selectionSet: selectionSet(node.selectionSet, ctx),
      };
    }
    case Kind.INLINE_FRAGMENT:
      return {
        ...node,
        typeCondition: node.typeCondition && typeRef(node.typeCondition, ctx),
        directives: directives(node.directives, ctx),
        selectionSet: selectionSet(node.selectionSet, ctx),
      };
    case Kind.FRAGMENT_SPREAD:
      return {
        ...node,
        name: nameNode(anon.name('fragment', node.name.value)),
        directives: directives(node.directives, ctx),
      };
  }
}

/** Compact one-line printer for field sets: `id organization { id }`. */
function printSelections(selections: ReadonlyArray<SelectionNode>): string {
  return selections.map(printSelection).join(' ');
}

function printSelection(node: SelectionNode): string {
  const dirs = (node.directives ?? []).map(d => ` ${print(d)}`).join('');
  const sub =
    node.kind !== Kind.FRAGMENT_SPREAD && node.selectionSet
      ? ` { ${printSelections(node.selectionSet.selections)} }`
      : '';
  switch (node.kind) {
    case Kind.FIELD: {
      const alias = node.alias ? `${node.alias.value}: ` : '';
      const args = node.arguments?.length
        ? `(${node.arguments.map(a => print(a)).join(', ')})`
        : '';
      return `${alias}${node.name.value}${args}${dirs}${sub}`;
    }
    case Kind.INLINE_FRAGMENT:
      return `...${node.typeCondition ? ` on ${node.typeCondition.name.value}` : ''}${dirs}${sub}`;
    case Kind.FRAGMENT_SPREAD:
      return `...${node.name.value}${dirs}`;
  }
}

/** `id organization { id }`, `{ currency }`, or `... on A { x }`. */
function fieldSetString(source: string, ctx: Context): string {
  const trimmed = source.trim();
  const braced = trimmed.startsWith('{');
  const op = parse(braced ? trimmed : `{${trimmed}}`, { noLocation: true }).definitions[0];
  if (op?.kind !== Kind.OPERATION_DEFINITION) throw new Error(`Invalid field set "${source}"`);
  const printed = printSelections(selectionSet(op.selectionSet, ctx).selections);
  const leading = /^\s*/.exec(source)?.[0] ?? '';
  return leading + (braced ? `{ ${printed} }` : printed);
}

// ---------------------------------------------------------------------------------------------
// Directive applications

type ArgumentTransform = (node: ValueNode, ctx: Context) => ValueNode;

const fieldSet: ArgumentTransform = (node, ctx) => mapString(node, s => fieldSetString(s, ctx));
const typeRefString: ArgumentTransform = (node, ctx) =>
  mapString(node, s => print(typeRef(parseType(s, { noLocation: true }), ctx)));
const subgraphName: ArgumentTransform = (node, ctx) => mapString(node, ctx.anon.subgraphName);
const graph: ArgumentTransform = (node, ctx) =>
  mapList(node, v => (v.kind === Kind.ENUM ? { ...v, value: ctx.graphValue(v.value) } : v));
const opaqueString: ArgumentTransform = (node, ctx) =>
  mapList(node, v => mapString(v, ctx.anon.string));
const typeNameString: ArgumentTransform = (node, ctx) => mapString(node, ctx.typeName);
const label: ArgumentTransform = (node, ctx) =>
  mapString(node, s => (/^percent\(\d+(\.\d+)?\)$/.test(s) ? s : ctx.anon.string(s)));
/** `@listSize(slicingArguments:)`: `first` or `input.pagination.first` */
const argumentPaths: ArgumentTransform = (node, ctx) =>
  mapList(node, v =>
    mapString(v, s =>
      s
        .split('.')
        .map(part => ctx.anon.name('input', part))
        .join('.'),
    ),
  );
/** `@listSize(sizedFields:)`: `edges` or `page.edges` */
const fieldPaths: ArgumentTransform = (node, ctx) =>
  mapList(node, v => mapString(v, s => s.split('.').map(ctx.fieldName).join('.')));
/** Supergraph contexts are `<subgraph name>__<context name>`. */
const supergraphContext: ArgumentTransform = (node, ctx) =>
  mapString(node, s => {
    const subgraph = [...ctx.graphNames.values()]
      .filter(name => s.startsWith(`${name}__`))
      .sort((a, b) => b.length - a.length)[0];
    if (subgraph === undefined) throw new Error(`Context "${s}" matches no subgraph`);
    const context = s.slice(subgraph.length + 2);
    return `${ctx.anon.subgraphName(subgraph)}__${ctx.anon.name('context', context)}`;
  });
const CONTEXT_ARGUMENT_FIELDS: Record<string, ArgumentTransform> = {
  context: supergraphContext,
  name: (node, ctx) => mapString(node, s => ctx.anon.name('input', s)),
  type: typeRefString,
  selection: fieldSet,
};

/** `spec.element` -> argument -> transform. Arguments not listed are kept, e.g. `@cost(weight:)`. */
const KNOWN_DIRECTIVES: Record<string, Record<string, ArgumentTransform>> = {
  'federation.key': { fields: fieldSet },
  'federation.requires': { fields: fieldSet },
  'federation.provides': { fields: fieldSet },
  'federation.override': { from: subgraphName, label },
  'federation.tag': { name: opaqueString },
  'federation.requiresScopes': { scopes: opaqueString },
  'federation.policy': { policies: opaqueString },
  'federation.composeDirective': {
    name: (node, ctx) => mapString(node, s => `@${ctx.directiveName(s.replace(/^@/, ''))}`),
  },
  /** Subgraph `@context(name: "ctx")` */
  'federation.context': { name: (node, ctx) => mapString(node, s => ctx.anon.name('context', s)) },
  /** `@fromContext(field: "$ctx { currency }")` */
  'federation.fromContext': {
    field: (node, ctx) =>
      mapString(node, s => {
        const match = /^(\s*)\$([_A-Za-z][_0-9A-Za-z]*)([\s\S]*)$/.exec(s);
        if (!match) throw new Error(`Cannot parse @fromContext field "${s}"`);
        const [, leading = '', context = '', selection = ''] = match;
        return `${leading}$${ctx.anon.name('context', context)}${fieldSetString(selection, ctx)}`;
      }),
  },
  'federation.listSize': { slicingArguments: argumentPaths, sizedFields: fieldPaths },
  'tag.tag': { name: opaqueString },
  'requiresScopes.requiresScopes': { scopes: opaqueString },
  'policy.policy': { policies: opaqueString },
  'context.context': { name: supergraphContext },
  'cost.listSize': { slicingArguments: argumentPaths, sizedFields: fieldPaths },
  'join.graph': { name: subgraphName, url: (node, ctx) => mapString(node, ctx.anon.url) },
  'join.type': { graph, key: fieldSet },
  'join.owner': { graph },
  'join.field': {
    graph,
    requires: fieldSet,
    provides: fieldSet,
    type: typeRefString,
    override: subgraphName,
    overrideLabel: label,
    contextArguments: (node, ctx) =>
      mapList(node, v =>
        v.kind !== Kind.OBJECT
          ? v
          : {
              ...v,
              fields: v.fields.map(f => {
                const transform = CONTEXT_ARGUMENT_FIELDS[f.name.value];
                return transform ? { ...f, value: transform(f.value, ctx) } : f;
              }),
            },
      ),
  },
  'join.implements': { graph, interface: typeNameString },
  'join.unionMember': { graph, member: typeNameString },
  'join.enumValue': { graph },
};

function directives<T extends DirectiveNode>(
  nodes: ReadonlyArray<T> | undefined,
  ctx: Context,
): T[] | undefined {
  return nodes?.map(node => directive(node, ctx) as T);
}

function directive(node: DirectiveNode, ctx: Context): DirectiveNode {
  const local = node.name.value;
  if (BUILTIN_DIRECTIVES.has(local)) {
    return {
      ...node,
      arguments: node.arguments?.map(arg => ({ ...arg, value: value(arg.value, ctx) })),
    };
  }
  const resolved = ctx.resolve(local, true);
  if (ctx.isKnown(resolved)) {
    if (resolved.spec === 'link' && resolved.element === 'link') return linkDirective(node, ctx);
    if (resolved.spec === 'join' && resolved.element === 'directive') {
      throw new Error('@join__directive is not supported.');
    }
    const transforms = KNOWN_DIRECTIVES[`${resolved.spec}.${resolved.element}`] ?? {};
    return {
      ...node,
      arguments: node.arguments?.map(arg => {
        const transform = transforms[arg.name.value];
        return transform ? { ...arg, value: transform(arg.value, ctx) } : arg;
      }),
    };
  }
  return {
    ...node,
    name: nameNode(ctx.directiveName(local)),
    arguments: node.arguments?.map(arg => ({
      ...arg,
      name: nameNode(ctx.anon.name('input', arg.name.value)),
      value: value(arg.value, ctx),
    })),
  };
}

/** Apollo specs are kept. Custom specs (e.g. for `@composeDirective`) get an anonymized URL and imports. */
function linkDirective(node: DirectiveNode, ctx: Context): DirectiveNode {
  const urlNode = argumentMap(node).get('url');
  const link = ctx.links.find(l => urlNode?.kind === Kind.STRING && l.url === urlNode.value);
  if (!link || link.known) return node;
  const { anon } = ctx;
  const element = (s: string) =>
    s.startsWith('@') ? `@${anon.name('directive', s.slice(1))}` : anon.name('type', s);
  const specPath = [link.name && anon.name('link', link.name), link.version]
    .filter(Boolean)
    .join('/');
  return {
    ...node,
    arguments: node.arguments?.map(arg => {
      switch (arg.name.value) {
        case 'url':
          return { ...arg, value: stringNode(`https://specs.anonymized.invalid/${specPath}`) };
        case 'as':
          return { ...arg, value: mapString(arg.value, s => anon.name('link', s)) };
        case 'import':
          return {
            ...arg,
            value: mapList(arg.value, v => {
              if (v.kind === Kind.STRING) return stringNode(element(v.value));
              if (v.kind !== Kind.OBJECT) return v;
              return {
                ...v,
                fields: v.fields.map(f => ({ ...f, value: mapString(f.value, element) })),
              };
            }),
          };
        default:
          return arg;
      }
    }),
  };
}

// ---------------------------------------------------------------------------------------------
// Type system documents (supergraph and subgraph SDL)

function inputValueDefinition(
  node: InputValueDefinitionNode,
  ctx: Context,
): InputValueDefinitionNode {
  return {
    ...node,
    description: undefined,
    name: nameNode(ctx.anon.name('input', node.name.value)),
    type: typeRef(node.type, ctx),
    defaultValue: value(node.defaultValue, ctx),
    directives: directives(node.directives, ctx),
  };
}

function fieldDefinition(node: FieldDefinitionNode, ctx: Context): FieldDefinitionNode {
  return {
    ...node,
    description: undefined,
    name: nameNode(ctx.fieldName(node.name.value)),
    arguments: node.arguments?.map(arg => inputValueDefinition(arg, ctx)),
    type: typeRef(node.type, ctx),
    directives: directives(node.directives, ctx),
  };
}

function isVerbatimType(name: string, ctx: Context): boolean {
  return FEDERATION_VERBATIM_TYPES.has(name) || ctx.isKnown(ctx.resolve(name, false));
}

function definition(node: DefinitionNode, ctx: Context): DefinitionNode {
  switch (node.kind) {
    case Kind.SCHEMA_DEFINITION:
      return {
        ...node,
        description: undefined,
        directives: directives<ConstDirectiveNode>(node.directives, ctx),
        operationTypes: node.operationTypes.map(op => ({ ...op, type: typeRef(op.type, ctx) })),
      };
    case Kind.SCHEMA_EXTENSION:
      return {
        ...node,
        directives: directives<ConstDirectiveNode>(node.directives, ctx),
        operationTypes: node.operationTypes?.map(op => ({ ...op, type: typeRef(op.type, ctx) })),
      };
    case Kind.DIRECTIVE_DEFINITION: {
      if (
        BUILTIN_DIRECTIVES.has(node.name.value) ||
        ctx.isKnown(ctx.resolve(node.name.value, true))
      ) {
        return node;
      }
      return {
        ...node,
        description: undefined,
        name: nameNode(ctx.directiveName(node.name.value)),
        arguments: node.arguments?.map(arg => inputValueDefinition(arg, ctx)),
      };
    }
    case Kind.OPERATION_DEFINITION:
    case Kind.FRAGMENT_DEFINITION:
      throw new Error(`Unexpected ${node.kind} in a type system document`);
  }

  const typeName = node.name.value;
  if (node.kind === Kind.ENUM_TYPE_DEFINITION && typeName === ctx.joinGraphEnum) {
    return {
      ...node,
      values: node.values?.map(v => ({
        ...v,
        name: nameNode(ctx.graphValue(v.name.value)),
        directives: directives(v.directives, ctx),
      })),
    };
  }
  if (isVerbatimType(typeName, ctx)) {
    // Keep the name, but still map directives: a subgraph's own `scalar FieldSet` gets
    // `@join__type(graph: ...)` in the supergraph, which would leak the subgraph names.
    return { ...node, directives: directives(node.directives, ctx) } as DefinitionNode;
  }

  const name = nameNode(ctx.typeName(typeName));
  switch (node.kind) {
    case Kind.SCALAR_TYPE_DEFINITION:
      return {
        ...node,
        description: undefined,
        name,
        directives: directives(node.directives, ctx),
      };
    case Kind.SCALAR_TYPE_EXTENSION:
      return { ...node, name, directives: directives(node.directives, ctx) };
    case Kind.OBJECT_TYPE_DEFINITION:
    case Kind.INTERFACE_TYPE_DEFINITION:
      return {
        ...node,
        description: undefined,
        name,
        directives: directives(node.directives, ctx),
        interfaces: node.interfaces?.map(i => typeRef(i, ctx)),
        fields: node.fields?.map(f => fieldDefinition(f, ctx)),
      };
    case Kind.OBJECT_TYPE_EXTENSION:
    case Kind.INTERFACE_TYPE_EXTENSION:
      return {
        ...node,
        name,
        directives: directives(node.directives, ctx),
        interfaces: node.interfaces?.map(i => typeRef(i, ctx)),
        fields: node.fields?.map(f => fieldDefinition(f, ctx)),
      };
    case Kind.UNION_TYPE_DEFINITION:
      return {
        ...node,
        description: undefined,
        name,
        directives: directives(node.directives, ctx),
        types: node.types?.map(t => typeRef(t, ctx)),
      };
    case Kind.UNION_TYPE_EXTENSION:
      return {
        ...node,
        name,
        directives: directives(node.directives, ctx),
        types: node.types?.map(t => typeRef(t, ctx)),
      };
    case Kind.ENUM_TYPE_DEFINITION:
    case Kind.ENUM_TYPE_EXTENSION:
      return {
        ...node,
        ...(node.kind === Kind.ENUM_TYPE_DEFINITION ? { description: undefined } : {}),
        name,
        directives: directives(node.directives, ctx),
        values: node.values?.map(v => ({
          ...v,
          description: undefined,
          name: nameNode(ctx.anon.name('enum', v.name.value)),
          directives: directives(v.directives, ctx),
        })),
      };
    case Kind.INPUT_OBJECT_TYPE_DEFINITION:
    case Kind.INPUT_OBJECT_TYPE_EXTENSION:
      return {
        ...node,
        ...(node.kind === Kind.INPUT_OBJECT_TYPE_DEFINITION ? { description: undefined } : {}),
        name,
        directives: directives(node.directives, ctx),
        fields: node.fields?.map(f => inputValueDefinition(f, ctx)),
      };
    default:
      throw new Error(`Unexpected definition kind ${node.kind} in a type system document`);
  }
}

function transformTypeSystem(doc: DocumentNode, ctx: Context): DocumentNode {
  return { ...doc, definitions: doc.definitions.map(def => definition(def, ctx)) };
}

// ---------------------------------------------------------------------------------------------
// Executable documents

function transformExecutable(doc: DocumentNode, ctx: Context): DocumentNode {
  const { anon } = ctx;
  return {
    ...doc,
    definitions: doc.definitions.map(def => {
      switch (def.kind) {
        case Kind.OPERATION_DEFINITION:
          return {
            ...def,
            name: def.name && nameNode(anon.name('operation', def.name.value)),
            variableDefinitions: def.variableDefinitions?.map(v => ({
              ...v,
              variable: value(v.variable, ctx),
              type: typeRef(v.type, ctx),
              defaultValue: value(v.defaultValue, ctx),
              directives: directives(v.directives, ctx),
            })),
            directives: directives(def.directives, ctx),
            selectionSet: selectionSet(def.selectionSet, ctx),
          };
        case Kind.FRAGMENT_DEFINITION:
          return {
            ...def,
            name: nameNode(anon.name('fragment', def.name.value)),
            typeCondition: typeRef(def.typeCondition, ctx),
            directives: directives(def.directives, ctx),
            selectionSet: selectionSet(def.selectionSet, ctx),
          };
        default:
          throw new Error(`Unexpected definition kind ${def.kind} in an executable document`);
      }
    }),
  };
}

// ---------------------------------------------------------------------------------------------
// Variables (JSON)

function anonymizeVariables(
  anon: Names,
  variables: Record<string, unknown>,
  source: string,
  schemaOrSdl: string | GraphQLSchema,
): Record<string, unknown> {
  const schema =
    typeof schemaOrSdl === 'string'
      ? buildASTSchema(parse(schemaOrSdl), { assumeValidSDL: true })
      : schemaOrSdl;
  const definitions = new Map<string, GraphQLInputType | undefined>();
  for (const def of parse(source, { noLocation: true }).definitions) {
    if (def.kind !== Kind.OPERATION_DEFINITION) continue;
    for (const v of def.variableDefinitions ?? []) {
      definitions.set(v.variable.name.value, typeFromAST(schema, v.type) as GraphQLInputType);
    }
  }

  const number = (n: number) =>
    Number(Number.isInteger(n) ? anon.int(String(n)) : anon.float(String(n)));
  const opaque = (v: unknown): unknown => {
    if (typeof v === 'string') return anon.string(v);
    if (typeof v === 'number') return number(v);
    if (Array.isArray(v)) return v.map(opaque);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [anon.string(k), opaque(x)]));
    }
    return v;
  };
  const walk = (v: unknown, type: GraphQLInputType | undefined): unknown => {
    if (!type) return opaque(v);
    if (v === null || v === undefined) return v;
    const nullable = getNullableType(type);
    if (isListType(nullable)) {
      return Array.isArray(v) ? v.map(x => walk(x, nullable.ofType)) : walk(v, nullable.ofType);
    }
    if (isInputObjectType(nullable) && typeof v === 'object') {
      const fields = nullable.getFields();
      return Object.fromEntries(
        Object.entries(v).map(([k, x]) => [anon.name('input', k), walk(x, fields[k]?.type)]),
      );
    }
    if (isEnumType(nullable)) return typeof v === 'string' ? anon.name('enum', v) : v;
    if (isScalarType(nullable) && nullable.name === 'Boolean') return v;
    return opaque(v);
  };

  return Object.fromEntries(
    Object.entries(variables ?? {}).map(([k, v]) => [
      anon.name('variable', k),
      walk(v, definitions.get(k)),
    ]),
  );
}

// ---------------------------------------------------------------------------------------------
// CLI

function main(argv: string[]) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      'key-file': { type: 'string' },
      name: { type: 'string' },
      url: { type: 'string' },
      variables: { type: 'string' },
      schema: { type: 'string' },
      'keep-numbers': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, ...rest] = positionals;
  if (!command || values.help) {
    const header = /\/\*\*([\s\S]*?)\*\//.exec(
      readFileSync(fileURLToPath(import.meta.url), 'utf8'),
    );
    process.stdout.write((header?.[1] ?? '').replace(/^ \* ?/gm, ''));
    return;
  }
  if (command === 'keygen') {
    process.stdout.write(`${generateKey()}\n`);
    return;
  }
  const key = values['key-file']
    ? readFileSync(values['key-file'], 'utf8')
    : process.env.HIVE_ANON_KEY;
  if (!key) throw new Error('Pass --key-file or set HIVE_ANON_KEY.');
  const anon = createAnonymizer({ key, keepNumbers: values['keep-numbers'] });
  const read = (file: string | undefined) => {
    if (!file) throw new Error(`Usage: ${command} <file>`);
    return readFileSync(file, 'utf8');
  };

  switch (command) {
    case 'supergraph':
      process.stdout.write(`${anon.supergraph(read(rest[0]))}\n`);
      return;
    case 'subgraph': {
      if (!values.name) throw new Error('--name is required for subgraphs');
      const result = anon.subgraph({ name: values.name, url: values.url, sdl: read(rest[0]) });
      process.stderr.write(`name: ${result.name}\n${result.url ? `url: ${result.url}\n` : ''}`);
      process.stdout.write(`${result.sdl}\n`);
      return;
    }
    case 'operation': {
      const source = read(rest[0]);
      if (!values.variables) {
        process.stdout.write(`${anon.operation(source)}\n`);
        return;
      }
      if (!values.schema) throw new Error('--variables requires --schema (the original schema)');
      const variables = anon.variables(
        JSON.parse(read(values.variables)),
        source,
        read(values.schema),
      );
      // With variables, print a GraphQL-over-HTTP request body.
      process.stdout.write(
        `${JSON.stringify({ query: anon.operation(source), variables }, null, 2)}\n`,
      );
      return;
    }
    case 'name': {
      const [kind, input] = rest;
      if (!kind || !KINDS.has(kind) || input === undefined) {
        throw new Error(`Usage: name <${[...KINDS].join('|')}> <name>`);
      }
      process.stdout.write(`${anon.name(kind as NameKind, input)}\n`);
      return;
    }
    case 'coordinate':
      if (!values.schema) throw new Error('--schema is required for coordinates');
      if (!rest[0]) throw new Error('Usage: coordinate --schema <file> <coordinate>');
      process.stdout.write(`${anon.coordinates(read(values.schema))(rest[0])}\n`);
      return;
    default:
      throw new Error(`Unknown command "${command}"`);
  }
}

// Only when this file itself is the entry point. Once bundled into another script,
// `import.meta.url` is the bundle, which is also `argv[1]`, so check the file name too.
const entryPoint = process.argv[1];
if (
  entryPoint &&
  fileURLToPath(import.meta.url) === entryPoint &&
  /anonymize-graphql\.[cm]?[jt]s$/.test(entryPoint)
) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
