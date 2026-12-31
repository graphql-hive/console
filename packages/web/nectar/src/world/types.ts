import type { AuditType } from './events';

/** How long before now something happened. Every date in the world is written this way. */
export type Duration = { minutes?: number; hours?: number; days?: number; weeks?: number };

export type Person = {
  /** The short name other parts of the world refer to this person by. */
  key: string;
  fullName: string;
  displayName: string;
  email: string;
  isAdmin?: boolean;
  /** The organization's identity provider made this account, through SCIM. */
  provisioned?: Provisioned;
};

export type Provisioned = {
  /** An `Organization.slug`. */
  by: string;
  /** What the identity provider calls them. */
  externalId: string;
  /** They had an account already, and nobody has confirmed that SCIM should manage it. */
  pending?: boolean;
  /** The identity provider turned them off. */
  disabled?: boolean;
};

export type Role = {
  name: string;
  description: string;
  /** A built-in role, which nobody can change or delete. */
  locked?: boolean;
  permissions: readonly string[];
};

/** One project a member's role reaches, and which of its targets. Every target when left out. */
export type Assignment = { project: string; targets?: readonly string[] };

export type Member = {
  /** A `Person.key`. */
  person: string;
  /** A `Role.name` of the same organization. */
  role: string;
  owner?: boolean;
  /** The projects the role reaches. The whole organization when left out. */
  assigned?: readonly Assignment[];
  /** How they sign in. Email and password when left out. */
  providers?: ReadonlyArray<'GITHUB' | 'GOOGLE' | 'OIDC' | 'USERNAME_PASSWORD'>;
  /** Their personal access tokens in this organization, newest first. */
  tokens?: readonly AccessToken[];
};

/** A key for the CLI and the API. An organization's, a project's or a member's own. */
export type AccessToken = {
  title: string;
  description?: string;
  created: Duration;
  /** How long from now it stops working. It never does when both are left out. */
  expiresIn?: Duration;
  /** It stopped working this long ago. */
  expired?: Duration;
  /** What it may do. A personal token left without any may do what its member may. */
  permissions?: readonly string[];
  /** The projects it reaches, for an organization's or a personal token. Everything when left out. */
  assigned?: readonly Assignment[];
  /** The targets it reaches, for a project's token. Every target when left out. */
  targets?: readonly string[];
};

/** A group the identity provider keeps through SCIM. Its members get the roles it is mapped to. */
export type Group = {
  name: string;
  created: Duration;
  /** `Person.key`s of members of the organization. */
  members: readonly string[];
  mappings: ReadonlyArray<{ role: string; assigned?: readonly Assignment[] }>;
};

/** A domain the organization says is its own, proven by a DNS record. */
export type Domain = {
  name: string;
  registered: Duration;
  /** Left out while the DNS record is still waited for. */
  verified?: Duration;
};

/** Sign-in through the organization's own identity provider (OIDC). */
export type SingleSignOn = {
  clientId: string;
  /** The last four characters of the client secret, which is all the API shows of it. */
  secretEnding: string;
  tokenEndpoint: string;
  userinfoEndpoint: string;
  authorizationEndpoint: string;
  additionalScopes?: readonly string[];
  /** The claim that tells users apart. `sub` when left out. */
  userIdClaim?: string;
  /** Only people who signed in through the provider can be members. */
  accessOnly?: boolean;
  /** New members can only join through the provider. */
  joinOnly?: boolean;
  requireInvitation?: boolean;
  /** An account has to be provisioned through SCIM before it can sign in. */
  provisioningRequired?: boolean;
  /** Addresses on a verified domain can only sign in through the provider. */
  verifiedDomainsRequired?: boolean;
  /** A `Role.name` new members get. Viewer when left out. */
  defaultRole?: string;
  defaultAssigned?: readonly Assignment[];
  domains?: readonly Domain[];
};

/** An invitation that is still waiting. It runs out a week after it was sent. */
export type Invitation = {
  email: string;
  /** A `Role.name` of the same organization. */
  role: string;
  sent: Duration;
  assigned?: readonly Assignment[];
  /** The address refuses mail, so the invitation never arrived. */
  bounced?: boolean;
};

/** A piece of SDL and what stands in its place: `[from, to]`. The first must be there exactly once. */
export type Edit = readonly [from: string, to: string];

/** One publish to a target, which made a schema version. */
export type Publish = {
  ago: Duration;
  /** A `Person.key`, or the name of a bot. */
  by: string;
  commit: string;
  /** The service published or removed. Left out in a monolith. */
  service?: string;
  /**
   * How the SDL read before this publish: each edit goes from the text as published to the text as
   * it was. Left out when nothing in the schema changed.
   */
  was?: readonly Edit[];
  /**
   * A publish that did not go together: each edit goes from the text before to the text published.
   * The publish after it put the service right.
   */
  broke?: readonly Edit[];
  /** The publish that brought the service in. */
  added?: boolean;
  /** The publish took the service out. This is the SDL it had. */
  removed?: string;
};

/** What a policy rule found in a checked schema. */
export type PolicyFinding = {
  rule: string;
  message: string;
  severity: 'warning' | 'error';
  /** A piece of the checked SDL the finding points at. */
  at: string;
};

/** A schema checked against a target before it is published. */
export type Check = {
  ago: Duration;
  /** A `Person.key`, or the name of a bot. */
  by: string;
  commit: string;
  service?: string;
  /** The pull request or branch it ran for, such as `acme/api#412`. */
  context?: string;
  /** From the target's schema to the one checked. Left out when they are the same. */
  change?: readonly Edit[];
  /** The whole SDL checked, as a check sent in the session has it. Instead of `change`. */
  sdl?: string;
  /** Somebody let its breaking changes through. `by` is a `Person.key`. */
  approved?: { by: string; ago: Duration; comment?: string };
  policy?: readonly PolicyFinding[];
};

/** A comment on a proposal, or on one coordinate of it, with the replies under it. */
export type Review = {
  ago: Duration;
  /** A `Person.key`. */
  by: string;
  body?: string;
  /** What it is about, such as `User.pronouns`, in which service. Left out for the whole proposal. */
  coordinate?: string;
  service?: string;
  /** The reviewer moved the proposal to this stage with the review. */
  moved?: ProposalStage;
  replies?: readonly { ago: Duration; by: string; body: string }[];
};

export type ProposalStage = 'DRAFT' | 'OPEN' | 'APPROVED' | 'IMPLEMENTED' | 'CLOSED';

/** A change to a target's schema put up for discussion before anyone builds it. */
export type Proposal = {
  title: string;
  description: string;
  stage: ProposalStage;
  /** A `Person.key`. */
  by: string;
  created: Duration;
  updated?: Duration;
  /** A check for each service it changes, newest first. An implemented proposal's are left out. */
  checks?: readonly Check[];
  reviews?: readonly Review[];
};

/** A graph cut from the target's own by the tags on its fields. */
export type Contract = {
  name: string;
  created: Duration;
  include?: readonly string[];
  exclude?: readonly string[];
  /** Types nothing in the contract reaches are kept. */
  keepUnreachable?: boolean;
};

/** One version of a client app, with the operations it may send (its persisted documents). */
export type AppDeployment = {
  /** The name and version the app reports as its client name and version. */
  name: string;
  version: string;
  created: Duration;
  /** Left out while it is still pending. */
  activated?: Duration;
  retired?: Duration;
  /**
   * When it last sent something, for one that is not among the project's clients any more. One
   * that is among them was used a moment ago; any other was never used.
   */
  lastUsed?: Duration;
};

/** When an app deployment may be retired. What is left out is what the API starts a target with. */
export type AppProtection = {
  enabled?: boolean;
  minDaysInactive?: number;
  minDaysSinceCreation?: number;
  maxTrafficPercentage?: number;
  trafficPeriodDays?: number;
  ruleLogic?: 'AND' | 'OR';
};

/** A key that reads a target's schema from the CDN. */
export type CdnToken = { alias: string; created: Duration };

/** Operations saved in the Lab for everyone who can open the target. */
export type Collection = {
  name: string;
  description?: string;
  created: Duration;
  updated?: Duration;
  operations: ReadonlyArray<{
    name: string;
    query: string;
    /** JSON, as text. */
    variables?: string;
    headers?: string;
  }>;
};

/** What composing a target on the newest composition version finds. */
export type Upgrade = {
  /** Nobody has tried it yet. */
  untried?: true;
  /** When it was last tried. */
  ran?: Duration;
  /** Why it does not go together on the newest version. */
  errors?: readonly string[];
  /**
   * Pieces of the supergraph that come out differently: each as it is served, then as the newest
   * version writes it.
   */
  supergraph?: ReadonlyArray<readonly [string, string]>;
  /** Contracts, by name, that fail on the newest version or serve something else on it. */
  contracts?: Readonly<
    Record<
      string,
      | { errors: readonly string[] }
      | { changes: ReadonlyArray<{ coordinate: string; change: string }> }
    >
  >;
};

export type Target = {
  slug: string;
  /** The number of the composition version it is set to. Its project's when left out. */
  compositionVersion?: number;
  /** Ready, with the same output, when left out. */
  upgrade?: Upgrade;
  /** When it was made. With its project when left out. */
  created?: Duration;
  /** When its schema was last published. Left out for a target nothing was published to. */
  published?: Duration;
  /**
   * Its publishes, newest first, ending with the first one. Without it a published target has the
   * one version, from `published`.
   */
  history?: readonly Publish[];
  /** Its schema checks, newest first. */
  checks?: readonly Check[];
  contracts?: readonly Contract[];
  proposals?: readonly Proposal[];
  /** The target's own schema, once something was published to it that its project's does not have. */
  schema?: Schema;
  /** Its metric alert rules, newest first. Their incidents come from running them over its usage. */
  alerts?: readonly AlertRule[];
  /** Its app deployments, newest first. */
  apps?: readonly AppDeployment[];
  appProtection?: AppProtection;
  cdnTokens?: readonly CdnToken[];
  /** The Lab's saved operations, in the order they were made. */
  collections?: readonly Collection[];
  /** The script the Lab runs before each request. */
  preflight?: { source: string; created: Duration; updated?: Duration };
  /** Names of the project's channels that are told when its schema changes. */
  notify?: readonly string[];
  /** What was changed on its settings page. The API's defaults when left out. */
  settings?: TargetSettings;
  /** Its keys from before access tokens, newest first. */
  registryTokens?: ReadonlyArray<{ name: string; created: Duration; lastUsed?: Duration }>;
};

export type TargetSettings = {
  /** Where the Lab sends requests. */
  endpoint?: string;
  /**
   * A breaking change only fails a check when something used what it breaks. Counted over 30
   * days, as a share of the requests unless `requestCount` is written.
   */
  conditional?: {
    period?: number;
    percentage?: number;
    requestCount?: number;
    /** Slugs of the targets whose usage is looked at. Its own when left out. */
    targets?: readonly string[];
    excludedClients?: readonly string[];
  };
  /** Dangerous changes fail a check too. */
  failDangerous?: boolean;
  /** Whoever ran a check may approve it. */
  selfApproval?: boolean;
};

/** Where a project's notifications are sent. */
export type Channel = {
  name: string;
  type: 'SLACK' | 'WEBHOOK' | 'MSTEAMS_WEBHOOK' | 'DISCORD';
  /** A Slack channel's name, or the URL the other kinds post to. */
  to: string;
  /**
   * Who else in the organization may use it: every project, or these `Project.slug`s beside the
   * project it is written in. Only that project when left out.
   */
  projects?: 'all' | readonly string[];
  /** Without a person, the API turned it off after it had been failing for two days. */
  disabled?: { ago: Duration; by?: string };
  /** It has answered every notification this way since then. */
  failing?: { since: Duration; code: number; text: string };
};

/** A saved Insights filter. A private one is only its maker's. */
export type SavedFilter = {
  name: string;
  description?: string;
  visibility: 'PRIVATE' | 'SHARED';
  /** A `Person.key`. */
  by: string;
  created: Duration;
  updated?: Duration;
  updatedBy?: string;
  views?: number;
  /** Operation names, from the project's operations. */
  operations?: readonly string[];
  excludeOperations?: boolean;
  clients?: ReadonlyArray<{ name: string; versions?: readonly string[] }>;
  excludeClients?: boolean;
  coordinates?: readonly string[];
  /** As Insights writes a range: "now-7d" to "now". */
  range?: { from: string; to: string };
};

export type AlertRule = {
  name: string;
  type: 'TRAFFIC' | 'ERROR_RATE' | 'LATENCY';
  /** For a latency rule only. */
  metric?: 'AVG' | 'P75' | 'P90' | 'P95' | 'P99';
  /** Requests, a percentage of failures, or milliseconds; or a percentage of change. */
  threshold: number;
  /** A fixed value when left out. */
  thresholdType?: 'FIXED_VALUE' | 'PERCENTAGE_CHANGE';
  /** Above when left out. */
  direction?: 'ABOVE' | 'BELOW';
  windowMinutes: number;
  /** How long it has to stay past the threshold before it fires, and under it before it resolves. */
  confirmationMinutes?: number;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  /** Names of the project's channels. */
  channels: readonly string[];
  /** The name of one of the project's shared filters. */
  filter?: string;
  /** A `Person.key`. */
  by: string;
  created: Duration;
  updated?: Duration;
  updatedBy?: string;
  /** On when left out. */
  enabled?: boolean;
};

/** How a project's requests have been moving over the last weeks. */
export type Trend = 'up' | 'steady' | 'down';

export type Traffic = {
  /** Requests in a usual week. */
  weekly: number;
  trend?: Trend;
  /** A bad stretch: more failures and slower answers on every target, for a few hours. */
  incident?: { daysAgo: number; atHour: number; hours: number };
  /** The share of requests the gateway traces. Without one, the project sends no traces. */
  traced?: number;
};

export type ProjectType = 'FEDERATION' | 'SINGLE' | 'STITCHING';

/** One of the schemas a federation or stitching project is put together from. */
export type Service = { name: string; sdl: string };

/** A project's schema: one SDL for a monolith, a service each for the parts of the others. */
export type Schema = { sdl: string } | { services: readonly Service[] };

/** A named operation the project's clients send. */
export type Operation = {
  name: string;
  document: string;
  /** How much of the traffic it is, against the other operations. 1 when left out. */
  share?: number;
  /** Its usual response time in milliseconds. 80 when left out. */
  latency?: number;
  /** The part of its requests that fail, from 0 to 1. 0.002 when left out. */
  failing?: number;
  /** The clients that send it, by name. Every client when left out. */
  clients?: readonly string[];
};

/** An app that sends operations, with the versions in use, newest first. */
export type Client = {
  name: string;
  versions: readonly string[];
  /** How much of the traffic it sends, against the other clients. 1 when left out. */
  share?: number;
};

export type Project = {
  slug: string;
  type: ProjectType;
  created: Duration;
  /** Left out for a project that reports no usage. */
  traffic?: Traffic;
  /** Schema versions published in a usual week. */
  publishes?: number;
  targets: readonly Target[];
  /** What its targets have published. Left out for a project nothing was published to. */
  schema?: Schema;
  operations?: readonly Operation[];
  clients?: readonly Client[];
  /** SDL merged into every schema of the project before it is checked or published. */
  baseSchema?: string;
  /** How a federation project is composed: by Hive when left out. */
  composition?: 'legacy' | { endpoint: string };
  /**
   * The number of the composition version its targets compose on unless they say otherwise.
   * Hive's default when left out.
   */
  compositionVersion?: number;
  channels?: readonly Channel[];
  /** Saved Insights filters, newest first. */
  filters?: readonly SavedFilter[];
  /** Its access tokens, newest first. */
  tokens?: readonly AccessToken[];
  policy?: Policy;
};

export type Plan = 'HOBBY' | 'PRO' | 'ENTERPRISE';

/** One lint rule of a schema policy, by the name the policy service has it under. */
export type PolicyRule = {
  rule: string;
  severity: 'OFF' | 'WARNING' | 'ERROR';
  /** The rule's options, as its JSON schema describes them. */
  options?: Readonly<Record<string, unknown>>;
};

/** The lint rules a schema check holds a schema to. A project's are merged over its organization's. */
export type Policy = {
  updated: Duration;
  rules: readonly PolicyRule[];
  /** An organization's projects may change its rules. They may when left out. */
  allowOverrides?: boolean;
};

/** A support ticket the organization opened. */
export type Ticket = {
  number: number;
  subject: string;
  description: string;
  priority: 'NORMAL' | 'HIGH' | 'URGENT';
  solved?: boolean;
  opened: Duration;
  /** What was said after the description, oldest first. */
  replies?: ReadonlyArray<{
    ago: Duration;
    body: string;
    fromSupport?: boolean;
    /** A `Person.key`, for a reply that is not from support. The one who opened it when left out. */
    by?: string;
  }>;
  /** A `Person.key`: the member who opened it. */
  by?: string;
};

/** How a Pro organization pays. Without one it has no subscription. */
export type Billing = {
  /** It pays by bank transfer, so nothing about cards or invoices is shown. */
  wire?: boolean;
  card?: { brand: string; last4: string; expMonth: number; expiresInYears: number };
  address?: {
    line1: string;
    line2?: string;
    city: string;
    state?: string;
    postalCode: string;
    country: string;
  };
  /** The operations it had bought in each month invoiced so far, newest first. */
  invoiced?: readonly number[];
  /** The last charge did not go through. */
  failing?: boolean;
};

export type Organization = {
  slug: string;
  plan: Plan;
  /** The operations a month a Pro organization has bought. Hobby has its plan's, Enterprise no limit. */
  operations?: number;
  /** Tracing is turned on for the organization by support. Off when left out. */
  tracing?: boolean;
  roles: readonly Role[];
  members: readonly Member[];
  invitations?: readonly Invitation[];
  /** Its own access tokens, newest first. */
  tokens?: readonly AccessToken[];
  policy?: Policy;
  tickets?: readonly Ticket[];
  billing?: Billing;
  sso?: SingleSignOn;
  /** SCIM provisioning is turned on for the organization by support. Off when left out. */
  scim?: boolean;
  groups?: readonly Group[];
  /** Only there to try layouts against, so the public demo leaves it out. */
  previewOnly?: boolean;
  /**
   * Recorded changes that nothing else in the world tells of, such as a role that was edited.
   * Publishes, approvals, invitations and new projects are in the audit log without being written.
   */
  audit?: readonly Audit[];
  /** Members worth seeing the organization as, one for each case of what a member may do. */
  viewAs?: ReadonlyArray<{
    /** A `Person.key` of a member. */
    person: string;
    /** The case, in a few words a preview can show beside the name. */
    shows: string;
  }>;
  /** What it has connected: Slack, and the GitHub repositories the app was given. */
  integrations?: { slack?: boolean; github?: readonly string[] };
  /** Its owner asked a member (a `Person.key`) to take it over, and they have not answered. */
  transfer?: { to: string; code: string; asked?: Duration };
  projects: readonly Project[];
};

/** One event in an organization's audit log. */
export type Audit = {
  ago: Duration;
  /** One of the API's audit event types, such as `ROLE_UPDATED`. */
  type: AuditType;
  /** A `Person.key`. Left out for what the identity provider did. */
  by?: string;
  /** A `Project.slug`, and a `Target.slug` in it. */
  project?: string;
  target?: string;
  /** What the API stores with an event of this type, without the ids nobody can write by hand. */
  metadata?: Record<string, unknown>;
};

/** What belongs to the person using nectar, whichever organization they are in. */
export type Viewer = {
  /** A `Person.key`. */
  person: string;
  /** What they pinned, by `Organization.slug`. Pins are never shown outside their organization. */
  pins?: Record<string, Pins>;
  /** What they chose not to see: Getting started for an organization, or a banner for a target. */
  hidden?: readonly Hidden[];
};

export type Hidden = {
  ago: Duration;
  /** The banner's name in the app. Getting started when left out. */
  banner?: string;
  /** An `Organization.slug`, and for a banner a project's and a target's slug in it. */
  organization: string;
  project?: string;
  target?: string;
};

export type PinType =
  | 'PROJECT'
  | 'TARGET'
  | 'GRAPH'
  | 'PAGE'
  | 'ALERT_RULE'
  | 'SAVED_FILTER'
  | 'SCHEMA_CHECK';

/** A page a person keeps at hand. The world names what it points at; nectar works out the address. */
export type Pin = {
  type: PinType;
  /** A `Project.slug`, and a `Target.slug` in it. */
  project?: string;
  target?: string;
  /**
   * What in that place: a contract's name for a graph, an alert rule's or saved filter's name, the
   * service of the newest check, or a page's path under the place.
   */
  of?: string;
  /** What the pin is called. The place's or the thing's own name when left out. */
  label?: string;
};

export type Pins = {
  ungrouped: readonly Pin[];
  groups: ReadonlyArray<{ name: string; pins: readonly Pin[] }>;
};
