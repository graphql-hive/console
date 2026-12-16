import {
  buildSchema,
  parse,
  TypeInfo,
  visit,
  visitWithTypeInfo,
  type GraphQLSchema,
} from 'graphql';
import type { Change } from '@graphql-inspector/core';
import { diffSchema } from '@graphql-inspector/core/diff/schema';
import { idOf } from './ids';
import { compose, type Composed } from './schemas/compose';
import type { Check, Duration, Edit, Operation, PolicyFinding, Publish, Schema } from './types';
import type { TargetNode } from './world';

/** One change between two schemas, as the API's own diff finds it, with who would notice. */
export type ChangeNode = {
  id: string;
  change: Change;
  /** The project's operations that use what changed. Empty for a change nobody would notice. */
  usedBy: readonly Operation[];
  approval?: { by: string; ago: Duration; check: CheckNode };
};

export type VersionNode = {
  id: string;
  target: TargetNode;
  publish: Publish;
  /** Every service as it stood after the publish, or the one SDL of a monolith. */
  schema: Schema;
  composed: Composed;
  /** The version before, and the last one before that went together. */
  previous?: VersionNode;
  diffable?: VersionNode;
  /** What changed since `diffable`. Empty when either does not go together. */
  changes: readonly ChangeNode[];
};

export type CheckNode = {
  __typename: 'SuccessfulSchemaCheck' | 'FailedSchemaCheck';
  id: string;
  target: TargetNode;
  check: Check;
  /** The version it was checked against. */
  against?: VersionNode;
  schema: Schema;
  composed: Composed;
  changes: readonly ChangeNode[];
  /** Breaking changes something uses that nobody has approved. */
  unapproved: readonly ChangeNode[];
  policy: readonly PolicyFinding[];
};

const where = (target: TargetNode) =>
  `${target.project.organization.data.slug}/${target.project.data.slug}/${target.data.slug}`;

const editOnce = (target: TargetNode, text: string, [from, to]: Edit) => {
  if (text.split(from).length !== 2) {
    throw new Error(
      `Nectar world: an edit of ${where(target)} needs this text exactly once: ${JSON.stringify(from)}`,
    );
  }
  return text.replace(from, () => to);
};

function edit(
  target: TargetNode,
  schema: Schema,
  service: string | undefined,
  edits: readonly Edit[],
): Schema {
  const change = (sdl: string) => edits.reduce((text, one) => editOnce(target, text, one), sdl);
  if ('sdl' in schema) {
    return { sdl: change(schema.sdl) };
  }
  if (!schema.services.some(one => one.name === service)) {
    throw new Error(`Nectar world: ${where(target)} has no service "${service}" to edit.`);
  }
  return {
    services: schema.services.map(one =>
      one.name === service ? { ...one, sdl: change(one.sdl) } : one,
    ),
  };
}

/** The schema as it stood before a publish. */
function before(target: TargetNode, schema: Schema, publish: Publish): Schema {
  if ('services' in schema && publish.added) {
    return { services: schema.services.filter(one => one.name !== publish.service) };
  }
  if ('services' in schema && publish.removed != null) {
    return { services: [...schema.services, { name: publish.service!, sdl: publish.removed }] };
  }
  return publish.was ? edit(target, schema, publish.service, publish.was) : schema;
}

const built = new Map<string, GraphQLSchema>();

const schemaOf = (sdl: string) => {
  let schema = built.get(sdl);
  if (!schema) {
    schema = buildSchema(sdl);
    built.set(sdl, schema);
  }
  return schema;
};

/** The schema coordinates an operation touches: `Type.field` and `Type.field.argument`. */
function coordinatesOf(schema: GraphQLSchema, operation: Operation): Set<string> {
  const found = new Set<string>();
  const info = new TypeInfo(schema);
  try {
    visit(
      parse(operation.document),
      visitWithTypeInfo(info, {
        Field(node) {
          const parent = info.getParentType();
          if (parent) {
            found.add(parent.name);
            found.add(`${parent.name}.${node.name.value}`);
            for (const argument of node.arguments ?? []) {
              found.add(`${parent.name}.${node.name.value}.${argument.name.value}`);
            }
          }
        },
      }),
    );
  } catch {
    // An operation the schema no longer accepts touches nothing in it.
  }
  return found;
}

function changesBetween(
  target: TargetNode,
  key: string,
  from: Composed | undefined,
  to: Composed,
): ChangeNode[] {
  if (!from?.sdl || !to.sdl) {
    return [];
  }
  const old = schemaOf(from.sdl);
  const touched = (target.project.data.operations ?? []).map(
    operation => [operation, coordinatesOf(old, operation)] as const,
  );
  return diffSchema(old, schemaOf(to.sdl)).map((change, index) => ({
    id: idOf('change', key, String(index)),
    change,
    usedBy:
      change.criticality.level === 'BREAKING' && change.path
        ? touched.filter(([, coordinates]) => coordinates.has(change.path!)).map(([one]) => one)
        : [],
  }));
}

const lazy = <Key extends string, Value>(object: object, key: Key, make: () => Value) => {
  let value: Value | undefined;
  let made = false;
  Object.defineProperty(object, key, {
    enumerable: true,
    get() {
      if (!made) {
        value = make();
        made = true;
      }
      return value;
    },
  });
};

export type History = { versions: readonly VersionNode[]; checks: readonly CheckNode[] };

const histories = new WeakMap<TargetNode, History>();

/**
 * A target's versions and checks, newest first, worked out from its project's schema and the
 * publishes and checks written for it. Composing and diffing happen when a version or check is
 * first looked at.
 */
export function historyOf(target: TargetNode): History {
  const held = histories.get(target);
  if (held) {
    return held;
  }
  const project = target.project.data;
  const publishes: readonly Publish[] =
    target.data.history ??
    (target.data.published && project.schema
      ? [{ ago: target.data.published, by: 'github-actions', commit: idOf(target.id).slice(0, 7) }]
      : []);

  const versions: VersionNode[] = [];
  let current = project.schema;
  for (const [index, publish] of publishes.entries()) {
    if (!current) {
      break;
    }
    const standing = current;
    const schema = publish.broke
      ? edit(target, standing, publish.service, publish.broke)
      : standing;
    const version = {
      id: idOf('version', target.id, publish.commit, String(publishes.length - index)),
      target,
      publish,
      schema,
    } as VersionNode;
    lazy(version, 'composed', () => compose(project.type, schema));
    lazy(version, 'changes', () =>
      changesBetween(target, version.id, version.diffable?.composed, version.composed),
    );
    versions.push(version);
    if (!publish.broke) {
      current = before(target, standing, publish);
    }
  }
  for (const [index, version] of versions.entries()) {
    version.previous = versions[index + 1];
    lazy(version, 'diffable', () => versions.slice(index + 1).find(one => one.composed.sdl));
  }

  const latestValid = () => versions.find(version => version.composed.sdl);
  const checks = (target.data.checks ?? []).map((check, index, all): CheckNode => {
    const node = {
      id: idOf('check', target.id, check.commit, String(all.length - index)),
      target,
      check,
      policy: check.policy ?? [],
    } as CheckNode;
    lazy(node, 'against', latestValid);
    lazy(node, 'schema', () => {
      const base = node.against?.schema ?? project.schema ?? { sdl: '' };
      return check.change ? edit(target, base, check.service, check.change) : base;
    });
    lazy(node, 'composed', () => compose(project.type, node.schema));
    lazy(node, 'changes', () =>
      changesBetween(target, node.id, node.against?.composed, node.composed).map(change =>
        check.approved && change.usedBy.length > 0
          ? { ...change, approval: { ...check.approved, check: node } }
          : change,
      ),
    );
    lazy(node, 'unapproved', () =>
      node.changes.filter(change => change.usedBy.length > 0 && !change.approval),
    );
    lazy(node, '__typename', () =>
      !node.composed.sdl ||
      node.unapproved.length > 0 ||
      node.policy.some(finding => finding.severity === 'error')
        ? 'FailedSchemaCheck'
        : 'SuccessfulSchemaCheck',
    );
    return node;
  });

  const history = { versions, checks };
  histories.set(target, history);
  return history;
}
