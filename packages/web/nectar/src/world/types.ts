/** How long before now something happened. Every date in the world is written this way. */
export type Duration = { minutes?: number; hours?: number; days?: number; weeks?: number };

export type Person = {
  /** The short name other parts of the world refer to this person by. */
  key: string;
  fullName: string;
  displayName: string;
  email: string;
  isAdmin?: boolean;
};

export type Role = {
  name: string;
  description: string;
  /** A built-in role, which nobody can change or delete. */
  locked?: boolean;
  permissions: readonly string[];
};

export type Member = {
  /** A `Person.key`. */
  person: string;
  /** A `Role.name` of the same organization. */
  role: string;
  owner?: boolean;
};

export type Target = {
  slug: string;
  /** When its schema was last published. Left out for a target nothing was published to. */
  published?: Duration;
  /** The names of its contracts, each a graph cut from the target's own. */
  contracts?: readonly string[];
};

/** How a project's requests have been moving over the last weeks. */
export type Trend = 'up' | 'steady' | 'down';

export type Traffic = {
  /** Requests in a usual week. */
  weekly: number;
  trend?: Trend;
};

export type ProjectType = 'FEDERATION' | 'SINGLE' | 'STITCHING';

/** One of the schemas a federation or stitching project is put together from. */
export type Service = { name: string; sdl: string };

/** A project's schema: one SDL for a monolith, a service each for the parts of the others. */
export type Schema = { sdl: string } | { services: readonly Service[] };

/** A named operation the project's clients send. */
export type Operation = { name: string; document: string };

/** An app that sends operations, with the versions in use, newest first. */
export type Client = { name: string; versions: readonly string[] };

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
};

export type Plan = 'HOBBY' | 'PRO' | 'ENTERPRISE';

export type Organization = {
  slug: string;
  plan: Plan;
  roles: readonly Role[];
  members: readonly Member[];
  projects: readonly Project[];
};

/** What belongs to the person using nectar, whichever organization they are in. */
export type Viewer = {
  /** A `Person.key`. */
  person: string;
};
