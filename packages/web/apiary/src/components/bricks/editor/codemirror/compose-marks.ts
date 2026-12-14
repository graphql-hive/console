import {
  getNamedType,
  isInterfaceType,
  isObjectType,
  isRequiredArgument,
  Kind,
  parse,
  type GraphQLField,
  type GraphQLInterfaceType,
  type GraphQLObjectType,
  type GraphQLSchema,
  type OperationDefinitionNode,
  type SelectionSetNode,
} from 'graphql';
import { type OperationKind } from '../../../../shared/operation-kinds';

/** A field of the operation, or one of its arguments, addressed the way the store's `toggleField` takes it. */
export type ComposeTarget = { rootOperation: OperationKind; path: string[]; argument?: string };

/** A picked field that starts its line: a ticked box goes before it. */
export type PickedMark = { pos: number; name: string; target: ComposeTarget };

/** The type of a picked field that opens a selection over several lines, for the end of its line. */
export type TypeMark = { pos: number; label: string };

/** A field of a type that the operation does not pick, or an argument a picked field does not pass. */
export type UnusedField = {
  kind: 'field' | 'argument';
  name: string;
  /** A field's required arguments, such as `(upc: ID!)`, with `…` for any optional ones. */
  signature: string;
  typeLabel: string;
  /** The schema coordinate, such as `Product.brand` or `Product.reviews(first:)`. */
  coordinate: string;
  target: ComposeTarget;
};

/** The fields a selection leaves out, drawn above the line that closes it. */
export type UnusedMark = {
  /** The start of the line the rows go above. */
  pos: number;
  /** An offset inside the operation the rows belong to, so a tick lands in the right one. */
  at: number;
  /** How far the rows are indented, in characters. */
  indent: number;
  rows: UnusedField[];
};

export type ComposeMarks = {
  picked: PickedMark[];
  types: TypeMark[];
  unused: UnusedMark[];
  /** The arguments each picked field does not pass, drawn under the line the field opens on. */
  arguments: UnusedMark[];
};

type Composite = GraphQLObjectType | GraphQLInterfaceType;

const INDENT = 2;

const rootTypeOf = (schema: GraphQLSchema, operation: OperationKind) => {
  if (operation === 'mutation') return schema.getMutationType();
  if (operation === 'subscription') return schema.getSubscriptionType();
  return schema.getQueryType();
};

// Optional arguments are left to the rows under the field once it is picked, so a row stays short.
const signatureOf = (field: GraphQLField<unknown, unknown>) => {
  if (field.args.length === 0) return '';
  const required = field.args.filter(isRequiredArgument);
  const shown = required.map(arg => `${arg.name}: ${String(arg.type)}`);
  if (required.length < field.args.length) shown.push('…');
  return `(${shown.join(', ')})`;
};

const unusedField = (
  parent: Composite,
  field: GraphQLField<unknown, unknown>,
  rootOperation: OperationKind,
  path: string[],
): UnusedField => ({
  kind: 'field',
  name: field.name,
  signature: signatureOf(field),
  typeLabel: String(field.type),
  coordinate: `${parent.name}.${field.name}`,
  target: { rootOperation, path: [...path, field.name] },
});

/**
 * Where the Compose view draws on an operation document: a box before each picked field, the type
 * of each field that opens a selection, and the fields each selection leaves out. Nothing is drawn
 * inside fragments. An empty document offers the fields of `emptyRoot`. Returns undefined while
 * the document does not parse.
 */
export const composeMarks = ({
  query,
  schema,
  unusedFields = true,
  emptyRoot = 'query',
}: {
  query: string;
  schema: GraphQLSchema;
  unusedFields?: boolean;
  emptyRoot?: OperationKind;
}): ComposeMarks | undefined => {
  const marks: ComposeMarks = { picked: [], types: [], unused: [], arguments: [] };

  if (query.trim() === '') {
    const root = rootTypeOf(schema, emptyRoot);
    if (root && unusedFields) {
      marks.unused.push({
        pos: 0,
        at: 0,
        indent: INDENT,
        rows: Object.values(root.getFields()).map(field => unusedField(root, field, emptyRoot, [])),
      });
    }
    return marks;
  }

  let operations: OperationDefinitionNode[];
  try {
    operations = parse(query).definitions.filter(
      (definition): definition is OperationDefinitionNode =>
        definition.kind === Kind.OPERATION_DEFINITION,
    );
  } catch {
    return undefined;
  }

  const lineStart = (pos: number) => query.lastIndexOf('\n', pos - 1) + 1;
  const lineEnd = (pos: number) => {
    const end = query.indexOf('\n', pos);
    return end === -1 ? query.length : end;
  };
  const startsLine = (pos: number) => query.slice(lineStart(pos), pos).trim() === '';

  const walk = (
    set: SelectionSetNode,
    parent: Composite,
    rootOperation: OperationKind,
    path: string[],
  ) => {
    if (!set.loc) return;
    const fields = parent.getFields();
    const close = set.loc.end - 1;
    const overLines = lineStart(close) > set.loc.start;
    const present = new Set<string>();

    for (const selection of set.selections) {
      if (selection.kind !== Kind.FIELD || !selection.loc) continue;
      const name = selection.name.value;
      present.add(name);
      const field = fields[name];
      if (!field) continue;

      const fieldPath = [...path, name];
      if (startsLine(selection.loc.start)) {
        marks.picked.push({
          pos: selection.loc.start,
          name,
          target: { rootOperation, path: fieldPath },
        });

        const passed = new Set(selection.arguments?.map(argument => argument.name.value));
        const rows = field.args
          .filter(arg => !passed.has(arg.name))
          .map(
            (arg): UnusedField => ({
              kind: 'argument',
              name: arg.name,
              signature: '',
              typeLabel: String(arg.type),
              coordinate: `${parent.name}.${name}(${arg.name}:)`,
              target: { rootOperation, path: fieldPath, argument: arg.name },
            }),
          );
        const opened = selection.selectionSet?.loc?.start ?? selection.loc.end;
        const under = lineEnd(opened) + 1;
        if (unusedFields && rows.length > 0 && under <= query.length) {
          marks.arguments.push({
            pos: under,
            at: selection.loc.start,
            indent: selection.loc.start - lineStart(selection.loc.start) + INDENT,
            rows,
          });
        }
      }

      const inner = selection.selectionSet;
      if (!inner?.loc) continue;
      if (lineStart(inner.loc.end - 1) > inner.loc.start) {
        marks.types.push({ pos: lineEnd(inner.loc.start), label: String(field.type) });
      }
      const named = getNamedType(field.type);
      if (isObjectType(named) || isInterfaceType(named)) {
        walk(inner, named, rootOperation, fieldPath);
      }
    }

    if (!unusedFields || !overLines || !startsLine(close)) return;
    const rows = Object.values(fields)
      .filter(field => !present.has(field.name))
      .map(field => unusedField(parent, field, rootOperation, path));
    if (rows.length === 0) return;

    const first = set.selections.find(
      selection => selection.loc && startsLine(selection.loc.start),
    );
    marks.unused.push({
      pos: lineStart(close),
      at: close,
      indent: first?.loc
        ? first.loc.start - lineStart(first.loc.start)
        : close - lineStart(close) + INDENT,
      rows,
    });
  };

  for (const operation of operations) {
    const root = rootTypeOf(schema, operation.operation);
    if (root) walk(operation.selectionSet, root, operation.operation, []);
  }

  return marks;
};
