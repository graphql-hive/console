import type { CodeLabelTone } from '@graphql-hive/honeycomb-primitives';
import type {
  CoordinateMetadata,
  CoordinateOperation,
  CoordinateUsageLabels,
} from '../components/blocks/schema/coordinate-usage';
import type {
  FederationRow,
  FederationTableLabels,
} from '../components/blocks/schema/federation-table';
import type {
  TypeFieldEntry,
  TypeFieldsLabels,
  TypeFieldTip,
} from '../components/blocks/schema/type-fields';
import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type { BarEntry } from '../components/data/bars/bars';
import type { TimeSeriesSeriesProps } from '../components/data/time-series/time-series';
import { dayTicks, formatCompact, formatTime, requestsHourly, valueTicks } from './charts';
import { formatCount } from './operations';
import {
  schemaDeprecatedFields,
  schemaKindWord,
  schemaTypes,
  schemaUnusedFields,
  type SchemaKind,
  type SchemaType,
} from './schema';

export type TypeField = {
  name: string;
  type?: string;
  /** Its arguments, which stay under it however the table sorts. */
  args?: TypeField[];
  subgraphs?: string[];
  /** Requests in the date range. 0 is a field nothing asked for. */
  requests: number;
  resolved?: number;
  /** Errors as a share of resolutions, in percent. */
  errorRate?: number;
  clients: number;
  metadata?: string[];
  deprecated?: boolean;
  /** Why it is deprecated, from the schema. */
  reason?: string;
  verdict?: { tone: CodeLabelTone; label: string; tip?: TypeFieldTip };
  tags?: string[];
  access?: TypeFieldTip;
  description?: string;
  /** Hidden from the API by `@inaccessible`. */
  hidden?: boolean;
  federation?: FederationRow[];
};

export type TypePage = {
  name: string;
  kind: SchemaKind;
  keyword: string;
  overline: string;
  subgraphs: readonly string[];
  implements?: string;
  description?: string;
  /** The headline, and what it says when the rule is off and when Hive has no usage. */
  title: string;
  titleRuleOff: string;
  titleNoUsage: string;
  /** What the rows are called: fields, members or values. */
  rows: 'fields' | 'members' | 'values';
  /** Resolutions, errors and metadata exist for the fields of objects and interfaces only. */
  resolves: boolean;
  requests: number;
  clients: number;
  operations: number;
  fields: TypeField[];
  federation?: FederationRow[];
  sdl: string;
};

const accounts = ['owner: accounts'];
const users = ['users'];

const verdicts = {
  stillCalled: {
    tone: 'danger',
    label: 'still called',
    tip: {
      title: 'Still called',
      body: '9.7K requests from 2 clients in the last 30 days, 0.5% of traffic. The rule allows up to 1%, so a schema check would pass, but admin-app and web would break.',
    },
  },
  underThreshold: {
    tone: 'info',
    label: 'under threshold',
    tip: {
      title: 'Under threshold',
      body: '1.3K requests from mobile-app in the last 30 days, 0.06% of traffic. The rule allows up to 1%, so a schema check would pass, but mobile-app would break.',
    },
  },
  safe: {
    tone: 'success',
    label: 'safe to remove',
    tip: {
      title: 'Safe to remove',
      body: 'No requests in the last 30 days. A schema check would pass, and no client Hive has seen would break.',
    },
  },
} satisfies Record<string, TypeField['verdict']>;

const clientWord = (count: number) => (count === 1 ? '1 client' : `${count} clients`);

/** What removing a deprecated field would do, from who asked for it in a date range. */
export const typeVerdict = (
  requests: number,
  clients: readonly string[],
  range: string,
): NonNullable<TypeField['verdict']> =>
  requests > 0
    ? {
        tone: 'danger',
        label: 'still called',
        tip: {
          title: 'Still called',
          body: `${formatCount(requests)} requests from ${clientWord(clients.length)} in ${range}. Removing it would break ${clients.join(', ') || 'whoever sent them'}.`,
        },
      }
    : {
        tone: 'success',
        label: 'safe to remove',
        tip: {
          title: 'Safe to remove',
          body: `No requests in ${range}. A schema check would pass, and no client Hive has seen would break.`,
        },
      };

const user: TypePage = {
  name: 'User',
  kind: 'object',
  keyword: 'type',
  overline: 'Object type · Defined in',
  subgraphs: ['users', 'reviews'],
  description: 'A person with access to one or more organizations.',
  title:
    'User is in 27% of requests in the last 7 days. One deprecated field is still called; one field is safe to remove.',
  titleRuleOff:
    'User is in 27% of requests in the last 7 days, and 3 of its fields are deprecated.',
  titleNoUsage:
    'User has 8 fields, three of them deprecated. Usage will show here once this target reports traffic.',
  rows: 'fields',
  resolves: true,
  requests: 486_000,
  clients: 12,
  operations: 47,
  fields: [
    {
      name: 'id',
      type: 'ID!',
      subgraphs: ['users', 'reviews'],
      requests: 486_000,
      resolved: 3_100_000,
      errorRate: 0,
      clients: 12,
      metadata: ['owner: accounts-platform', 'pii: false'],
      description: 'Stable across renames. Use it as the cache key.',
    },
    {
      name: 'displayName',
      type: 'String!',
      subgraphs: users,
      requests: 301_500,
      resolved: 1_900_000,
      errorRate: 0,
      clients: 9,
      metadata: accounts,
      description: 'The name shown beside everything this person does.',
    },
    {
      name: 'email',
      type: 'String!',
      subgraphs: users,
      requests: 212_000,
      resolved: 212_400,
      errorRate: 2.1,
      clients: 7,
      metadata: ['owner: accounts', 'pii: email'],
      tags: ['@override'],
      description: 'Where notifications and invitations are sent.',
      federation: [
        {
          subgraph: 'users',
          directive: '@override(from: "accounts")',
          meaning: 'Resolves email in place of the accounts subgraph.',
        },
      ],
    },
    {
      name: 'reviews',
      type: 'ReviewConnection!',
      subgraphs: ['reviews'],
      requests: 44_800,
      resolved: 44_800,
      errorRate: 0.3,
      clients: 3,
      metadata: ['owner: reviews'],
      description: 'Reviews this person wrote, newest first.',
      args: [
        {
          name: 'first',
          type: 'Int',
          requests: 31_200,
          clients: 3,
          description: 'How many to return.',
        },
        {
          name: 'after',
          type: 'ID',
          requests: 0,
          clients: 0,
          description: 'The cursor to start after.',
        },
      ],
    },
    {
      name: 'fullName',
      type: 'String!',
      subgraphs: users,
      requests: 9700,
      resolved: 9900,
      errorRate: 0.4,
      clients: 2,
      metadata: ['owner: accounts', 'pii: name'],
      deprecated: true,
      reason: 'Use displayName',
      verdict: verdicts.stillCalled,
      access: {
        title: 'Access',
        body: 'Signed-in requests only, and they also need the read:users scope. Set by @authenticated and @requiresScopes.',
      },
      description: 'First and last name in one string.',
      federation: [
        {
          subgraph: 'users',
          directive: '@shareable',
          meaning: 'Resolves fullName. Another subgraph may resolve it too.',
        },
        {
          subgraph: 'reviews',
          directive: '@external',
          meaning: 'Doesn’t resolve it. Reads it from users for @requires on Review.authorLine.',
        },
        {
          directive: '@authenticated',
          meaning: 'Only signed-in requests can read fullName. The router turns the rest away.',
        },
        {
          directive: '@requiresScopes(scopes: [["read:users"]])',
          meaning: 'The request also needs the read:users scope.',
        },
        {
          directive: '@tag(name: "public")',
          meaning: 'Included in contracts that keep the public tag.',
        },
      ],
    },
    {
      name: 'nickname',
      type: 'String',
      subgraphs: users,
      requests: 310,
      resolved: 310,
      errorRate: 0,
      clients: 1,
      metadata: accounts,
      deprecated: true,
      verdict: verdicts.underThreshold,
    },
    {
      name: 'handle',
      type: 'String',
      subgraphs: users,
      requests: 0,
      clients: 0,
      metadata: accounts,
      deprecated: true,
      verdict: verdicts.safe,
    },
    {
      name: 'legacyId',
      type: 'String',
      subgraphs: users,
      requests: 0,
      clients: 0,
      metadata: accounts,
    },
    {
      name: 'internalNotes',
      type: 'String',
      subgraphs: users,
      requests: 0,
      clients: 0,
      metadata: accounts,
      hidden: true,
    },
  ],
  federation: [
    {
      subgraph: 'users',
      directive: '@key(fields: "id")',
      meaning: 'Owns User. Other subgraphs add fields to it by id.',
    },
    {
      subgraph: 'reviews',
      directive: '@key(fields: "id", resolvable: false)',
      meaning: 'Points to users by id, but can’t fetch a User itself.',
    },
  ],
  sdl: `"""A person with access to one or more organizations."""
type User {
  id: ID!
  displayName: String!
  email: String!
  reviews(first: Int, after: ID): ReviewConnection!
  fullName: String! @deprecated(reason: "Use displayName")
  handle: String @deprecated
  nickname: String @deprecated
  legacyId: String
}`,
};

const actor: TypePage = {
  name: 'Actor',
  kind: 'interface',
  keyword: 'interface',
  overline: 'Interface · Defined in',
  subgraphs: users,
  implements: 'implements Node',
  description: 'Anyone or anything that can act in an organization.',
  title: 'Actor is in 22% of requests in the last 7 days. One field hasn’t been queried.',
  titleRuleOff: 'Actor is in 22% of requests in the last 7 days.',
  titleNoUsage: 'Actor has 4 fields. Usage will show here once this target reports traffic.',
  rows: 'fields',
  resolves: true,
  requests: 398_000,
  clients: 11,
  operations: 39,
  fields: [
    {
      name: 'id',
      type: 'ID!',
      subgraphs: users,
      requests: 398_000,
      resolved: 2_400_000,
      errorRate: 0,
      clients: 11,
      metadata: accounts,
    },
    {
      name: 'displayName',
      type: 'String!',
      subgraphs: users,
      requests: 251_300,
      resolved: 1_300_000,
      errorRate: 0,
      clients: 9,
      metadata: accounts,
    },
    {
      name: 'avatarUrl',
      type: 'String',
      subgraphs: users,
      requests: 9700,
      resolved: 9900,
      errorRate: 0.4,
      clients: 2,
      metadata: accounts,
    },
    {
      name: 'homepage',
      type: 'String',
      subgraphs: users,
      requests: 0,
      clients: 0,
      metadata: accounts,
    },
  ],
  sdl: `"""Anyone or anything that can act in an organization."""
interface Actor implements Node {
  id: ID!
  displayName: String!
  avatarUrl: String
  homepage: String
}`,
};

const checkResult: TypePage = {
  name: 'CheckResult',
  kind: 'union',
  keyword: 'union',
  overline: 'Union · Defined in',
  subgraphs: ['checks'],
  description: 'What a schema check found.',
  title: 'CheckResult is in 1% of requests in the last 7 days. One member hasn’t been queried.',
  titleRuleOff: 'CheckResult is in 1% of requests in the last 7 days.',
  titleNoUsage: 'CheckResult has 3 members. Usage will show here once this target reports traffic.',
  rows: 'members',
  resolves: false,
  requests: 18_600,
  clients: 4,
  operations: 6,
  fields: [
    { name: 'SuccessfulCheck', subgraphs: ['checks'], requests: 17_900, clients: 4 },
    { name: 'FailedCheck', subgraphs: ['checks'], requests: 9700, clients: 2 },
    { name: 'SkippedCheck', subgraphs: ['checks'], requests: 0, clients: 0 },
  ],
  sdl: `"""What a schema check found."""
union CheckResult = SuccessfulCheck | FailedCheck | SkippedCheck`,
};

const projectType: TypePage = {
  name: 'ProjectType',
  kind: 'enum',
  keyword: 'enum',
  overline: 'Enum · Defined in',
  subgraphs: ['projects'],
  description: 'How a project’s schemas are combined.',
  title: 'ProjectType is in 4% of requests in the last 7 days. Every value is in use.',
  titleRuleOff: 'ProjectType is in 4% of requests in the last 7 days.',
  titleNoUsage: 'ProjectType has 3 values. Usage will show here once this target reports traffic.',
  rows: 'values',
  resolves: false,
  requests: 78_200,
  clients: 6,
  operations: 14,
  fields: [
    { name: 'FEDERATION', subgraphs: ['projects'], requests: 61_000, clients: 6 },
    { name: 'STITCHING', subgraphs: ['projects'], requests: 9700, clients: 2 },
    { name: 'SINGLE', subgraphs: ['projects'], requests: 7500, clients: 2 },
  ],
  sdl: `"""How a project’s schemas are combined."""
enum ProjectType {
  FEDERATION
  STITCHING
  SINGLE
}`,
};

const targetReferenceInput: TypePage = {
  name: 'TargetReferenceInput',
  kind: 'input',
  keyword: 'input',
  overline: 'Input · Defined in',
  subgraphs: ['projects'],
  description: 'Points to one target, by its ID or its slugs.',
  title:
    'TargetReferenceInput is in 19% of requests in the last 7 days. One field hasn’t been sent.',
  titleRuleOff: 'TargetReferenceInput is in 19% of requests in the last 7 days.',
  titleNoUsage:
    'TargetReferenceInput has 3 fields. Usage will show here once this target reports traffic.',
  rows: 'fields',
  resolves: false,
  requests: 342_700,
  clients: 12,
  operations: 58,
  fields: [
    {
      name: 'bySelector',
      type: 'TargetSelectorInput',
      subgraphs: ['projects'],
      requests: 333_000,
      clients: 12,
    },
    { name: 'byId', type: 'ID', subgraphs: ['projects'], requests: 9700, clients: 2 },
    { name: 'legacyPath', type: 'String', subgraphs: ['projects'], requests: 0, clients: 0 },
  ],
  sdl: `"""Points to one target, by its ID or its slugs."""
input TargetReferenceInput {
  bySelector: TargetSelectorInput
  byId: ID
  legacyPath: String
}`,
};

const money: TypePage = {
  name: 'Money',
  kind: 'scalar',
  keyword: 'scalar',
  overline: 'Scalar · Defined in',
  subgraphs: ['products'],
  description: 'An amount and its currency, written as a decimal and an ISO 4217 code.',
  title: 'Money is in 4% of requests in the last 7 days.',
  titleRuleOff: 'Money is in 4% of requests in the last 7 days.',
  titleNoUsage: 'Usage of Money will show here once this target reports traffic.',
  rows: 'fields',
  resolves: false,
  requests: 71_300,
  clients: 5,
  operations: 11,
  fields: [],
  sdl: `"""An amount and its currency, written as a decimal and an ISO 4217 code."""
scalar Money`,
};

const drawn = [user, actor, checkResult, projectType, targetReferenceInput, money];

// Figma draws six types in full. The rest of the rail gets a short invented list, so every row
// opens a page.
const invented: Record<string, string[]> = {
  Query: ['me: User', 'organization: Organization', 'project: Project', 'target: Target'],
  Mutation: ['createProject: Project!', 'updateMe: User!', 'inviteMember: Member!'],
  Target: ['id: ID!', 'slug: String!', 'project: Project!', 'latestVersion: SchemaVersion'],
  Organization: ['id: ID!', 'slug: String!', 'members: [Member!]!', 'projects: [Project!]!'],
  Product: ['id: ID!', 'name: String!', 'price: Money!'],
  Order: ['id: ID!', 'total: Money!', 'placedAt: String!'],
  Review: ['id: ID!', 'body: String!', 'author: User!'],
  Project: ['id: ID!', 'slug: String!', 'type: ProjectType!', 'targets: [Target!]!'],
  Member: ['id: ID!', 'user: User!', 'role: String!'],
  SchemaVersion: ['id: ID!', 'sdl: String!', 'createdAt: String!'],
  AccessScope: ['READ', 'WRITE', 'ADMIN'],
  SearchResult: ['Product', 'Review', 'User'],
  UpdateMeInput: ['displayName: String', 'email: String', 'avatarUrl: String'],
};

export const typeOverlines: Record<SchemaKind, string> = {
  root: 'Root type · Defined in',
  object: 'Object type · Defined in',
  interface: 'Interface · Defined in',
  input: 'Input · Defined in',
  enum: 'Enum · Defined in',
  union: 'Union · Defined in',
  scalar: 'Scalar · Defined in',
};

const allRequests = 1_800_000;

function invent(type: SchemaType): TypePage {
  const resolves = type.kind === 'root' || type.kind === 'object' || type.kind === 'interface';
  const rows = type.kind === 'union' ? 'members' : type.kind === 'enum' ? 'values' : 'fields';
  const owner = type.metadata?.owner?.map(value => `owner: ${value}`).slice(0, 1);
  const flagged = (list: typeof schemaUnusedFields) =>
    list.filter(field => field.name.startsWith(`${type.name}.`));
  const deprecated = flagged(schemaDeprecatedFields);
  const unused = flagged(schemaUnusedFields).filter(
    field => !deprecated.some(other => other.name === field.name),
  );
  const fields: TypeField[] = [
    ...(invented[type.name] ?? []).map((signature, index): TypeField => {
      const [name, fieldType] = signature.split(': ');
      const requests = Math.round(type.requests / (index * 1.6 + 1));
      return {
        name: name!,
        type: fieldType,
        subgraphs: [type.subgraphs[index % type.subgraphs.length]!],
        requests,
        resolved: resolves ? Math.round(requests * 1.4) : undefined,
        errorRate: resolves ? 0 : undefined,
        clients: Math.max(1, 9 - index * 2),
        metadata: resolves ? owner : undefined,
      };
    }),
    ...deprecated.map((field): TypeField => {
      const called = field.requests !== 'unused';
      const requests = called
        ? Math.round(
            Number.parseFloat(field.requests!) * (field.requests!.endsWith('K') ? 1000 : 1),
          )
        : 0;
      return {
        name: field.name.split('.')[1]!,
        type: field.type,
        subgraphs: [field.subgraph],
        requests,
        resolved: called ? requests : undefined,
        errorRate: called ? 0 : undefined,
        clients: called ? Number(field.clients) : 0,
        metadata: owner,
        deprecated: true,
        verdict: called ? verdicts.stillCalled : verdicts.safe,
      };
    }),
    ...unused.map(
      (field): TypeField => ({
        name: field.name.split('.')[1]!,
        type: field.type,
        subgraphs: [field.subgraph],
        requests: 0,
        clients: 0,
        metadata: resolves ? owner : undefined,
      }),
    ),
  ];
  const share = Math.max(1, Math.round((type.requests / allRequests) * 100));
  const title = `${type.name} is in ${share}% of requests in the last 7 days.`;
  const keyword = schemaKindWord[type.kind];
  const body =
    type.kind === 'union'
      ? ` = ${fields.map(field => field.name).join(' | ')}`
      : type.kind === 'scalar'
        ? ''
        : ` {\n${fields.map(field => `  ${field.name}${field.type ? `: ${field.type}` : ''}${field.deprecated ? ' @deprecated' : ''}`).join('\n')}\n}`;
  return {
    name: type.name,
    kind: type.kind,
    keyword,
    overline: typeOverlines[type.kind],
    subgraphs: type.subgraphs,
    title,
    titleRuleOff: title,
    titleNoUsage: `Usage of ${type.name} will show here once this target reports traffic.`,
    rows,
    resolves,
    requests: type.requests,
    clients: Math.max(2, Math.round(share / 4) + 2),
    operations: Math.max(3, Math.round(share * 1.5)),
    fields,
    sdl: `${keyword} ${type.name}${body}`,
  };
}

/** The page of every type in the rail, by name. */
export const typePages: Record<string, TypePage> = Object.fromEntries([
  ...schemaTypes.map(type => [type.name, invent(type)] as const),
  ...drawn.map(page => [page.name, page] as const),
]);

/** The types Figma draws in full, for the preview's control. */
export const drawnTypes = drawn.map(page => page.name);

/** The row Figma selects on each drawn type. */
export const drawnSelection: Record<string, { field?: string; argument?: string }> = {
  User: { field: 'fullName', argument: 'reviews.after' },
  Actor: { field: 'avatarUrl' },
  CheckResult: { field: 'FailedCheck' },
  ProjectType: { field: 'STITCHING' },
  TargetReferenceInput: { field: 'byId' },
  Money: {},
};

const rowWords = {
  fields: { title: 'Fields', one: 'Field', this: 'field' },
  members: { title: 'Members', one: 'Member', this: 'member' },
  values: { title: 'Values', one: 'Value', this: 'value' },
};

export const typeFieldsLabels = (rows: TypePage['rows']): TypeFieldsLabels => ({
  title: rowWords[rows].title,
  field: rowWords[rows].one,
  subgraph: 'Subgraph',
  requests: 'Requests',
  resolved: 'Resolved',
  errors: 'Errors',
  clients: 'Clients',
  metadata: 'Metadata',
  deprecated: 'deprecated',
  showDescriptions: 'Show descriptions',
  showInaccessible: 'Show inaccessible',
});

export const federationTableLabels = (table: string): FederationTableLabels => ({
  table,
  subgraph: 'Subgraph',
  directives: 'Directives',
  meaning: 'What it means',
  supergraph: 'supergraph',
});

export const coordinateUsageLabels = (coordinate: string): CoordinateUsageLabels => ({
  who: `Who uses ${coordinate}`,
  numbers: `${coordinate} in numbers`,
  requests: `Requests with ${coordinate}`,
  resolutions: 'Resolutions and errors',
  errorCodesOverTime: 'Error codes over time',
  operations: 'Operations',
  clients: 'Clients',
  federation: 'Federation',
  metadata: 'Metadata',
  errorCodes: 'Error codes',
  publishedBy: 'Published by',
  operation: 'Operation',
  reqs: 'Reqs',
  ofTotal: 'Of total',
  run: 'Run',
  runWithVariables: 'Run…',
  name: 'Name',
  value: 'Value',
  from: 'From',
  federationTable: federationTableLabels('Federation'),
});

const dash = '–';
const noUsage = { value: dash, change: dash, caption: 'no usage reported yet' };

/** The type's own stats. `usage` off is a target that reports no traffic yet. */
export function typeNumbers(page: TypePage, usage = true): StatGroupEntry[] {
  const subject =
    page.rows === 'fields' && page.kind !== 'scalar' && page.kind !== 'input'
      ? `a ${page.name} field`
      : page.name;
  const listed = page.fields.filter(field => !field.hidden);
  const unused = listed.filter(field => field.requests === 0).length;
  const deprecated = listed.filter(field => field.deprecated).length;
  const growing = page.name === 'User' || page.name === 'Actor';
  return [
    usage
      ? {
          label: 'Requests',
          value: formatCount(page.requests),
          change: page.name === 'User' ? '↑ 3.1%' : page.name === 'Actor' ? '↑ 2.4%' : dash,
          tone: growing ? 'success' : undefined,
          caption: `with ${subject}`,
        }
      : { label: 'Requests', ...noUsage },
    usage
      ? {
          label: 'Clients',
          value: String(page.clients),
          change: page.name === 'User' ? '1 new' : dash,
          caption: `sent ${subject}`,
        }
      : { label: 'Clients', ...noUsage },
    usage
      ? {
          label: 'Operations',
          value: String(page.operations),
          change: dash,
          caption: subject === page.name ? `use ${page.name}` : `select ${subject}`,
        }
      : { label: 'Operations', ...noUsage },
    ...(page.kind === 'scalar'
      ? []
      : [
          {
            label: rowWords[page.rows].title,
            value: String(listed.length),
            change: usage ? `${unused} unused` : `${deprecated} deprecated`,
            caption: usage && page.resolves ? `${deprecated} deprecated` : undefined,
          },
        ]),
  ];
}

type EntryOptions = {
  /** Off for a target that reports no traffic: every number is a dash. */
  usage?: boolean;
  /** Off when Conditional Breaking Changes is off: deprecated stands alone. */
  verdicts?: boolean;
  /** The selected row's id. */
  selected?: string;
  /** Where a row goes: the page with it selected, or with nothing selected for the current row. */
  link?: (selected: string | undefined) => Pick<TypeFieldEntry, 'href' | 'render'>;
};

/** A field or an argument as a row of the fields table. */
export function typeFieldEntry(
  field: TypeField,
  parent?: TypeField,
  { usage = true, verdicts = true, selected, link }: EntryOptions = {},
): TypeFieldEntry {
  const id = parent ? `${parent.name}.${field.name}` : field.name;
  const current = id === selected;
  const called = field.requests > 0;
  return {
    id,
    name: field.args?.length
      ? `${field.name}(${typePageText.arguments(field.args.length)})`
      : field.name,
    type: field.type,
    argument: parent !== undefined,
    current,
    ...link?.(current ? undefined : id),
    deprecated: field.deprecated,
    verdict: usage && verdicts ? field.verdict : undefined,
    tags: field.tags,
    access: field.access,
    description: field.description,
    subgraphs: parent ? undefined : field.subgraphs,
    requests: !usage ? dash : called ? formatCount(field.requests) : typePageText.unused,
    unused: usage && !called,
    resolved: field.resolved === undefined || !usage ? dash : formatCount(field.resolved),
    errors: field.errorRate === undefined || !usage ? dash : `${field.errorRate.toFixed(1)}%`,
    errorsHigh: usage && (field.errorRate ?? 0) >= 1,
    clients: usage && called ? field.clients : dash,
    metadata: parent ? undefined : field.metadata,
    hidden: field.hidden ? typePageText.inaccessible : undefined,
  };
}

/** Every row of a type, arguments under their fields. */
export const typeFieldEntries = (page: TypePage, options?: EntryOptions): TypeFieldEntry[] =>
  page.fields.flatMap(field => [
    typeFieldEntry(field, undefined, options),
    ...(field.args ?? []).map(arg => typeFieldEntry(arg, field, options)),
  ]);

const hourlyTotal = requestsHourly.requests.reduce((sum, value) => sum + value, 0);

// The smallest round ceiling over `max` that splits into four even steps.
const ceiling = (max: number): { yMax: number; step: number } => {
  const rough = Math.max(1, max) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(nice => nice * power >= rough)! * power;
  return { yMax: step * 4, step };
};

const dayNumbers = dayTicks(requestsHourly.start, 7).map(tick => ({
  ...tick,
  label: tick.label.split(' ')[0]!,
}));

type Line = {
  label: string;
  color: TimeSeriesSeriesProps['series'][number]['color'];
  total: number;
  area?: boolean;
};

/** A week's chart with Figma's shape, scaled so each line adds up to its total. */
function weekChart(label: string, lines: Line[], half = false): TimeSeriesSeriesProps {
  const series = lines.map(line => ({
    label: line.label,
    color: line.color,
    area: line.area ?? true,
    values: requestsHourly.requests.map(value => (value / hourlyTotal) * line.total),
  }));
  const { yMax, step } = ceiling(Math.max(...series.flatMap(line => line.values)));
  return {
    label,
    kind: 'area',
    series,
    yMax,
    yTicks: valueTicks(yMax, step, formatCompact),
    xTicks: half ? dayNumbers : dayTicks(requestsHourly.start, 7),
    formatPoint: index => formatTime(requestsHourly.start + index * requestsHourly.step),
    formatValue: value => formatCompact(Math.round(value)),
  };
}

const operationNames = [
  'AccountMenu',
  'MemberList',
  'InviteDialog',
  'SearchPeople',
  'OrgSettings',
  'ProfileCard',
  'ReviewCard',
  'ProductPage',
  'TargetHeader',
  'ProjectSwitcher',
  'CheckDetails',
  'BillingSummary',
];
const hashes = ['a41c', '02be', '77d0', 'e3b9', '5f10'];
const clientNames = [
  'admin-app',
  'web',
  'mobile-app',
  'checkout',
  'Hive CLI',
  'partner-portal',
  'support-desk',
  'data-export',
  'ios-widget',
  'android-widget',
  'docs-site',
  'status-page',
];

// Shares that fall away like Figma's: 41, 24, 13, 5, 3 and a long tail.
const shareAt = (index: number) => [0.41, 0.24, 0.13, 0.05, 0.03][index] ?? 0.14 / (index - 2) / 6;
const pairShares = [0.81, 0.17, 0.02];

const percent = (share: number) => (share < 0.005 ? '<1%' : `${Math.round(share * 100)}%`);

function operationRows(total: number, count: number, shares: (index: number) => number) {
  return Array.from({ length: count }, (_, index): CoordinateOperation => {
    const share = shares(index);
    return {
      hash: hashes[index] ?? (6699 + index * 3895).toString(16).slice(0, 4),
      name:
        index < operationNames.length
          ? operationNames[index]!
          : `${operationNames[index % operationNames.length]}V${Math.floor(index / operationNames.length) + 1}`,
      requests: formatCount(Math.round(total * share)),
      ofTotal: percent(share),
      needsVariables: index === 1,
    };
  });
}

function clientBars(count: number, shares: (index: number) => number): BarEntry[] {
  return Array.from({ length: count }, (_, index) => {
    const share = shares(index);
    return { label: clientNames[index % clientNames.length]!, value: percent(share), share };
  });
}

const typeClientShares = (index: number) => [0.44, 0.23, 0.12, 0.09][index] ?? 0.12 / 8;

export type TypeUsage = {
  requestsChart: TimeSeriesSeriesProps;
  /** Every operation and client. The page shows the first few and adds more on request. */
  operations: CoordinateOperation[];
  clients: BarEntry[];
};

/** The whole type's usage, shown while no row is selected. */
export const typeUsage = (page: TypePage): TypeUsage => ({
  requestsChart: weekChart(`Requests with ${page.name}`, [
    { label: 'Requests', color: 'accent', total: page.requests },
  ]),
  operations: operationRows(page.requests, page.operations, shareAt),
  clients: clientBars(page.clients, typeClientShares),
});

export type FieldUsage = {
  coordinate: string;
  summary: string;
  /** Whether the field can be tried: arguments, members, values and input fields can't. */
  tryable: boolean;
  stats?: StatGroupEntry[];
  requestsChart?: TimeSeriesSeriesProps;
  resolutionsChart?: TimeSeriesSeriesProps;
  errorCodesChart?: TimeSeriesSeriesProps;
  operations?: CoordinateOperation[];
  clients?: BarEntry[];
  federation?: FederationRow[];
  metadata?: CoordinateMetadata[];
  errorCodes?: BarEntry[];
};

/** Finds `fullName`, or `reviews.after` for an argument. */
export function findField(
  page: TypePage,
  id: string,
): { field: TypeField; parent?: TypeField } | undefined {
  const [name, argument] = id.split('.');
  const parent = page.fields.find(field => field.name === name);
  if (!parent || argument === undefined) {
    return parent ? { field: parent } : undefined;
  }
  const field = parent.args?.find(other => other.name === argument);
  return field ? { field, parent } : undefined;
}

/** What one field, argument, member or value is used by. `metrics` off leaves out resolutions and errors. */
export function fieldUsage(page: TypePage, id: string, metrics = true): FieldUsage | undefined {
  const found = findField(page, id);
  if (!found) {
    return undefined;
  }
  const { field, parent } = found;
  const coordinate = parent
    ? `${page.name}.${parent.name}(${field.name}:)`
    : `${page.name}.${field.name}`;
  const word = parent ? 'argument' : rowWords[page.rows].this;
  const verb = page.kind === 'input' || parent ? 'sent' : 'queried';
  const reason = field.reason ? `Deprecation reason: ${field.reason}. ` : '';
  const tryable = page.resolves && !parent;
  if (field.requests === 0) {
    return {
      coordinate,
      tryable,
      summary: `${reason}Not ${verb} in the last 7 days. This ${word} is not used by any client.`,
    };
  }
  const requests = formatCount(field.requests);
  const resolves = metrics && page.resolves && !parent && field.resolved !== undefined;
  const errors = resolves ? Math.round((field.resolved! * (field.errorRate ?? 0)) / 100) : 0;
  const operations = Math.min(3, page.operations);
  const clients = clientBars(Math.min(field.clients, 4), index =>
    field.clients === 1 ? 1 : (pairShares[index] ?? 0.01) + (index === 1 ? 0.02 : 0),
  );
  return {
    coordinate,
    tryable,
    summary: `${reason}This ${word} has been ${verb} in ${requests} requests by ${field.clients} ${field.clients === 1 ? 'client' : 'clients'}.`,
    stats: [
      { label: 'Requests', value: requests, change: '↓ 12%', caption: `included this ${word}` },
      ...(resolves
        ? [
            {
              label: 'Resolved',
              value: formatCount(field.resolved!),
              change: `${(field.resolved! / field.requests).toFixed(2)}× per request`,
              caption: 'times it ran',
            },
            {
              label: 'Errors',
              value: formatCount(errors),
              change: `${(field.errorRate ?? 0).toFixed(1)}%`,
              tone: errors > 0 ? ('danger' as const) : undefined,
              caption: 'of resolutions',
            },
          ]
        : []),
      {
        label: 'Clients',
        value: String(field.clients),
        change: clients
          .slice(0, 2)
          .map(client => client.label)
          .join(', '),
        caption: `sent this ${word}`,
      },
      {
        label: 'Operations',
        value: String(operations),
        change: `of ${page.operations}`,
        caption: `that ${page.resolves ? 'select' : 'use'} ${page.name}`,
      },
    ],
    requestsChart: weekChart(`Requests with ${coordinate}`, [
      { label: 'Requests', color: 'accent', total: field.requests },
    ]),
    resolutionsChart: resolves
      ? weekChart(
          'Resolutions and errors',
          [
            { label: 'Resolutions', color: 'accent', total: field.resolved! },
            { label: 'Errors', color: 'danger', total: errors, area: false },
          ],
          true,
        )
      : undefined,
    errorCodesChart:
      resolves && errors > 0
        ? weekChart(
            'Error codes over time',
            [
              { label: 'BAD_USER_INPUT', color: 'danger', total: errors * 0.82, area: false },
              { label: 'UNAUTHENTICATED', color: 'warning', total: errors * 0.18, area: false },
            ],
            true,
          )
        : undefined,
    operations: operationRows(field.requests, operations, index => pairShares[index] ?? 0),
    clients,
    federation: parent ? undefined : field.federation,
    metadata:
      resolves && field.metadata?.length
        ? field.metadata.map(pair => {
            const [name, value] = pair.split(': ');
            return { name: name!, value: value!, from: field.subgraphs?.[0] ?? page.subgraphs[0]! };
          })
        : undefined,
    errorCodes:
      resolves && errors > 0
        ? [
            { label: 'BAD_USER_INPUT', value: '82%', share: 0.82 },
            { label: 'UNAUTHENTICATED', value: '18%', share: 0.18 },
          ]
        : undefined,
  };
}

const docs = 'https://the-guild.dev/graphql/hive/docs';

/** The wording of Figma's type page, chapters 2 to 4, 8 and 9. */
export const typePageText = {
  unused: 'unused',
  arguments: (count: number) => `${count} ${count === 1 ? 'argument' : 'arguments'}`,
  inaccessible: '@inaccessible',
  federation: (name: string) => `${name} in the federation`,
  numbers: (name: string) => `${name} in numbers`,
  definition: 'Definition',
  viewInSdl: 'View in SDL',
  tryField: 'Try this field',
  service: 'Service',
  showing: (shown: number, total: number) => `Showing ${shown} of ${total}`,
  showMore: (count: number) => `Show ${count} more`,
  hidden: {
    unused: (shown: number, total: number, rows: string) =>
      `Showing ${shown} of ${total} ${rows}. The other ${total - shown} were queried in the last 7 days.`,
    other: (shown: number, total: number, rows: string) =>
      `Showing ${shown} of ${total} ${rows}. The other ${total - shown} don’t match the filters.`,
    clear: 'Clear filter',
    clearAll: 'Clear filters',
  },
  noEndpoint: {
    text: 'Add a GraphQL endpoint to this target to run operations from here.',
    link: 'Open settings',
  },
  notices: {
    waiting: {
      text: 'Hive is waiting for your first collected operation. You can collect usage of your GraphQL API with Hive Client.',
      link: { label: 'Read the docs', href: `${docs}/schema-registry/usage-reporting` },
    },
    ruleOff: {
      text: 'Conditional Breaking Changes is off for this target. Turn it on and Hive can say which deprecated fields are safe to remove, based on real traffic.',
      link: {
        label: 'Read the docs',
        href: `${docs}/management/targets#conditional-breaking-changes`,
      },
      action: 'Open settings',
      dismiss: 'Dismiss',
    },
    resolutions: {
      lead: 'Resolutions were recently added.',
      text: 'Your gateway only just started reporting resolutions and errors, so earlier days have none.',
    },
    subscriptions: {
      lead: 'Subscriptions aren’t counted yet.',
      text: 'These numbers cover queries and mutations only.',
      link: {
        label: 'Follow the GitHub issue',
        href: 'https://github.com/graphql-hive/console/issues',
      },
    },
    notComposed: {
      text: 'The latest publish did not compose; showing the last composed version.',
      link: 'See what failed',
    },
  },
  notFound: {
    title: (name: string) => `Type ${name} not found`,
    text: 'There’s no type with this name in the latest version.',
    action: 'Browse all types',
  },
  failed: {
    title: (name: string) => `Couldn’t load ${name}`,
    text: 'This error was reported automatically to our technical support team. Error ID: 3f9c21ab',
    retry: 'Retry',
  },
};
