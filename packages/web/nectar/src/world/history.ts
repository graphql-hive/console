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
import { length } from './time';
import type {
  Check,
  Duration,
  Edit,
  Operation,
  PolicyFinding,
  ProjectType,
  Proposal,
  ProposalStage,
  Publish,
  Review,
  Schema,
} from './types';
import type { TargetNode } from './world';

/** One change between two schemas, as the API's own diff finds it, with who would notice. */
export type ChangeNode = {
  id: string;
  target: TargetNode;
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

/** A proposal as it stands now: its stage and reviews change as people act on it. */
export type ProposalNode = {
  id: string;
  target: TargetNode;
  data: Proposal;
  stage: ProposalStage;
  updated: Duration;
  reviews: ReviewNode[];
};

export type ReviewNode = { id: string; proposal: ProposalNode; data: Review; replies: ReplyNode[] };
export type ReplyNode = { id: string; ago: Duration; by: string; body: string };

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

/** An SDL as a schema, built once. */
export const schemaOf = (sdl: string) => {
  let schema = built.get(sdl);
  if (!schema) {
    schema = buildSchema(sdl);
    built.set(sdl, schema);
  }
  return schema;
};

/** The schema coordinates an operation touches: `Type.field` and `Type.field.argument`. */
export function coordinatesOf(schema: GraphQLSchema, operation: Operation): Set<string> {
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
    target,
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
    configurable: true,
    get() {
      if (!made) {
        value = make();
        made = true;
      }
      return value;
    },
  });
};

/** Lets a failed check's breaking changes through, as a member does from the check's page. */
export function approve(node: CheckNode, approved: NonNullable<Check['approved']>): void {
  const changes = node.changes.map(change =>
    change.usedBy.length > 0 ? { ...change, approval: { ...approved, check: node } } : change,
  );
  node.check = { ...node.check, approved };
  const set = (key: string, value: unknown) =>
    Object.defineProperty(node, key, { value, enumerable: true, configurable: true });
  set('changes', changes);
  set('unapproved', []);
  set(
    '__typename',
    node.policy.some(finding => finding.severity === 'error')
      ? 'FailedSchemaCheck'
      : 'SuccessfulSchemaCheck',
  );
}

export type History = {
  versions: readonly VersionNode[];
  checks: readonly CheckNode[];
  /** The checks that ran for a proposal, newest first. */
  checksOf(proposal: ProposalNode): readonly CheckNode[];
  /** Runs a check now, for the target or for one of its proposals. */
  run(check: Check, proposal?: ProposalNode): CheckNode;
};

/** A schema with one service's SDL put in its place, or the monolith's replaced. */
function put(type: ProjectType, schema: Schema, service: string | undefined, sdl: string): Schema {
  if (type === 'SINGLE') {
    return { sdl };
  }
  const services = 'services' in schema ? schema.services : [];
  const name = service ?? '';
  return {
    services: services.some(one => one.name === name)
      ? services.map(one => (one.name === name ? { ...one, sdl } : one))
      : [...services, { name, sdl }],
  };
}

const proposals = new WeakMap<TargetNode, ProposalNode[]>();

/** A target's proposals, newest first. */
export function proposalsOf(target: TargetNode): ProposalNode[] {
  let held = proposals.get(target);
  if (!held) {
    const written = (target.data.proposals ?? []).map((data, index, all): ProposalNode => {
      const proposal: ProposalNode = {
        id: idOf('proposal', target.id, String(all.length - index)),
        target,
        data,
        stage: data.stage,
        updated: data.updated ?? data.created,
        reviews: [],
      };
      proposal.reviews = (data.reviews ?? []).map((review, at) => ({
        id: idOf('review', proposal.id, String(at)),
        proposal,
        data: review,
        replies: (review.replies ?? []).map((reply, under) => ({
          id: idOf('reply', proposal.id, String(at), String(under)),
          ...reply,
        })),
      }));
      return proposal;
    });
    held = written.sort((a, b) => length(a.data.created) - length(b.data.created));
    proposals.set(target, held);
  }
  return held;
}

const schemaNow = (target: TargetNode) => target.data.schema ?? target.project.data.schema;

function publishesOf(target: TargetNode): readonly Publish[] {
  const schema = schemaNow(target);
  if (target.data.history || !target.data.published || !schema) {
    return target.data.history ?? [];
  }
  return [
    {
      ago: target.data.published,
      by: 'github-actions',
      commit: idOf(target.id).slice(0, 7),
      // A publish to a project of services is always of one of them.
      service: 'services' in schema ? schema.services.at(-1)?.name : undefined,
    },
  ];
}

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
  const publishes = publishesOf(target);

  const versions: VersionNode[] = [];
  let current = schemaNow(target);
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

  // The newest version that went together and was there when the check ran.
  const standingAt = (check: Check) => {
    const valid = versions.filter(version => version.composed.sdl);
    return valid.find(version => length(version.publish.ago) >= length(check.ago)) ?? valid.at(-1);
  };
  const checkOf = (check: Check, key: string): CheckNode => {
    const node = {
      id: idOf('check', target.id, check.commit, key),
      target,
      check,
      policy: check.policy ?? [],
    } as CheckNode;
    lazy(node, 'against', () => standingAt(check));
    lazy(node, 'schema', () => {
      const base = node.against?.schema ?? schemaNow(target) ?? { sdl: '' };
      if (check.sdl != null) {
        return put(project.type, base, check.service, check.sdl);
      }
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
  };
  const checks = (target.data.checks ?? []).map((check, index, all) =>
    checkOf(check, String(all.length - index)),
  );
  const proposed = new Map<ProposalNode, CheckNode[]>();

  const history: History = {
    versions,
    checks,
    run(check, proposal) {
      // Written down as well, for the history a publish works out again.
      if (proposal) {
        const held = [...history.checksOf(proposal)];
        const node = checkOf(check, `${proposal.id}/${held.length + 1}`);
        proposal.data = { ...proposal.data, checks: [check, ...held.map(one => one.check)] };
        proposal.updated = {};
        proposed.set(proposal, [node, ...held]);
        return node;
      }
      const node = checkOf(check, String(checks.length + 1));
      target.data = { ...target.data, checks: [check, ...(target.data.checks ?? [])] };
      checks.unshift(node);
      return node;
    },
    checksOf(proposal) {
      let held = proposed.get(proposal);
      if (!held) {
        const written = proposal.data.checks ?? [];
        held = written.map((check, index, all) =>
          checkOf(check, `${proposal.id}/${all.length - index}`),
        );
        proposed.set(proposal, held);
      }
      return held;
    },
  };
  histories.set(target, history);
  return history;
}

export type Published = { version: VersionNode; implemented: readonly ProposalNode[] };

/**
 * Publishes an SDL to a target, as the CLI does: a new version on top, valid or not. An approved
 * proposal whose change this is becomes implemented.
 */
export function publish(
  target: TargetNode,
  input: { sdl: string; service?: string; by: string; commit: string },
): Published {
  const standing = schemaNow(target);
  const type = target.project.data.type;
  const old =
    standing &&
    ('sdl' in standing
      ? standing.sdl
      : standing.services.find(one => one.name === input.service)?.sdl);
  const next: Schema =
    type === 'SINGLE'
      ? { sdl: input.sdl }
      : {
          services: [
            ...(standing && 'services' in standing ? standing.services : []).filter(
              one => one.name !== input.service,
            ),
            { name: input.service ?? '', sdl: input.sdl },
          ],
        };
  const composes = compose(type, next).sdl != null;
  const about = { ago: {}, by: input.by, commit: input.commit, service: input.service };
  const entry: Publish =
    old == null
      ? { ...about, added: true }
      : old === input.sdl
        ? about
        : composes
          ? { ...about, was: [[input.sdl, old]] }
          : { ...about, broke: [[old, input.sdl]] };

  // What the proposals ask for has to be read before the schema under them moves.
  const asked = proposalsOf(target)
    .filter(proposal => proposal.stage === 'APPROVED')
    .filter(proposal =>
      historyOf(target)
        .checksOf(proposal)
        .some(
          check =>
            check.check.service === input.service &&
            ('sdl' in check.schema
              ? check.schema.sdl
              : check.schema.services.find(one => one.name === input.service)?.sdl) === input.sdl,
        ),
    );

  target.data = {
    ...target.data,
    published: {},
    history: [entry, ...publishesOf(target)],
    schema: composes ? next : standing,
  };
  histories.delete(target);
  const implemented = composes ? asked : [];
  for (const proposal of implemented) {
    proposal.stage = 'IMPLEMENTED';
    proposal.updated = {};
  }
  return { version: historyOf(target).versions[0]!, implemented };
}

/** The target's schema as it is served: its newest version that composed. */
export function servedSchema(target: TargetNode): GraphQLSchema | undefined {
  const sdl = historyOf(target).versions.find(version => version.composed.sdl)?.composed.sdl;
  return sdl ? schemaOf(sdl) : undefined;
}

/** Whether an operation touches a schema coordinate, in the target's schema as it is served. */
export function touches(target: TargetNode, coordinate: string): (operation: Operation) => boolean {
  const schema = servedSchema(target);
  const found = new Map<Operation, boolean>();
  return operation => {
    let touched = found.get(operation);
    if (touched === undefined) {
      touched = schema ? coordinatesOf(schema, operation).has(coordinate) : false;
      found.set(operation, touched);
    }
    return touched;
  };
}

/** A check of a target by its id, one of its own or one that ran for a proposal. */
export function checkBy(target: TargetNode, id: string): CheckNode | undefined {
  const history = historyOf(target);
  return (
    history.checks.find(one => one.id === id) ??
    proposalsOf(target)
      .flatMap(proposal => history.checksOf(proposal))
      .find(one => one.id === id)
  );
}

const serviceSdl = (schema: Schema, service: string | undefined) =>
  'sdl' in schema ? schema.sdl : schema.services.find(one => one.name === service)?.sdl;

/** A proposal's newest check for each service: what it asks for as it stands. */
export function latestChecksOf(proposal: ProposalNode): CheckNode[] {
  const seen = new Set<string>();
  return historyOf(proposal.target)
    .checksOf(proposal)
    .filter(check => {
      const service = check.check.service ?? '';
      const first = !seen.has(service);
      seen.add(service);
      return first;
    });
}

const asked = new WeakMap<CheckNode, { schema: Schema; composed: Composed }>();

/**
 * The target's schema with everything a proposal asks for put in, and whether that goes together.
 * Each check only has its own service's change. Undefined for a proposal without checks.
 */
export function proposedOf(
  proposal: ProposalNode,
): { schema: Schema; composed: Composed } | undefined {
  const checks = latestChecksOf(proposal);
  const [latest] = checks;
  if (!latest) {
    return undefined;
  }
  let held = asked.get(latest);
  if (!held) {
    const type = proposal.target.project.data.type;
    const schema = checks.reduceRight((standing, check) => {
      const sdl = serviceSdl(check.schema, check.check.service);
      return sdl == null ? standing : put(type, standing, check.check.service, sdl);
    }, latest.against?.schema ?? latest.schema);
    held = { schema, composed: checks.length === 1 ? latest.composed : compose(type, schema) };
    asked.set(latest, held);
  }
  return held;
}

/** One service as a version has it, and the publish that made it so. */
export type SubgraphNode = {
  id: string;
  serviceName: string;
  sdl: string;
  revision: string | null;
  version: VersionNode;
};

export type SubgraphDiffNode =
  | { __typename: 'SubgraphDiffAdded' | 'SubgraphDiffUnchanged'; subgraphVersion: SubgraphNode }
  | { __typename: 'SubgraphDiffRemoved'; removedSubgraphVersion: SubgraphNode }
  | {
      __typename: 'SubgraphDiffChanged';
      subgraphVersion: SubgraphNode;
      previousSubgraphVersion: SubgraphNode;
      changes: readonly ChangeNode[];
    };

/** The commit a service of a version was last published with. */
export function revisionOf(version: VersionNode, service: string): string | null {
  for (let at: VersionNode | undefined = version; at; at = at.previous) {
    if (at.publish.service === service && at.publish.removed == null) {
      return at.publish.commit;
    }
  }
  return null;
}

const subgraphOf = (version: VersionNode, service: { name: string; sdl: string }): SubgraphNode => {
  const revision = revisionOf(version, service.name);
  return {
    id: idOf('subgraph', version.target.id, service.name, revision ?? version.id),
    serviceName: service.name,
    sdl: service.sdl,
    revision,
    version,
  };
};

/**
 * What a version did to each service since the version before it, by service name. A changed
 * service comes with what its change alone does to the API, against the last version that went
 * together. Nothing for a monolith.
 */
export function subgraphDiffsOf(version: VersionNode): SubgraphDiffNode[] | null {
  if ('sdl' in version.schema) {
    return null;
  }
  const { target, previous, diffable } = version;
  const type = target.project.data.type;
  const now = version.schema.services;
  const before = previous && 'services' in previous.schema ? previous.schema.services : [];
  const differing = diffable
    ? now.filter(one => serviceSdl(diffable.schema, one.name) !== one.sdl)
    : [];
  const changesOf = (service: { name: string; sdl: string }): readonly ChangeNode[] => {
    if (!diffable) {
      return [];
    }
    // The one service that differs is the whole of what the version changed.
    if (
      differing.length === 1 &&
      differing[0]!.name === service.name &&
      now.length >= before.length
    ) {
      return version.changes;
    }
    return changesBetween(
      target,
      `${version.id}/${service.name}`,
      diffable.composed,
      compose(type, put(type, diffable.schema, service.name, service.sdl)),
    );
  };
  const diffs = [
    ...now.map((service): SubgraphDiffNode => {
      const was = before.find(one => one.name === service.name);
      const subgraphVersion = subgraphOf(version, service);
      if (!previous || !was) {
        return { __typename: 'SubgraphDiffAdded', subgraphVersion };
      }
      return was.sdl === service.sdl
        ? { __typename: 'SubgraphDiffUnchanged', subgraphVersion }
        : {
            __typename: 'SubgraphDiffChanged',
            subgraphVersion,
            previousSubgraphVersion: subgraphOf(previous, was),
            changes: changesOf(service),
          };
    }),
    ...before
      .filter(was => !now.some(one => one.name === was.name))
      .map(
        (was): SubgraphDiffNode => ({
          __typename: 'SubgraphDiffRemoved',
          removedSubgraphVersion: subgraphOf(previous!, was),
        }),
      ),
  ];
  const nameOf = (diff: SubgraphDiffNode) =>
    (diff.__typename === 'SubgraphDiffRemoved' ? diff.removedSubgraphVersion : diff.subgraphVersion)
      .serviceName;
  return diffs.sort((a, b) => (nameOf(a) < nameOf(b) ? -1 : nameOf(a) > nameOf(b) ? 1 : 0));
}
