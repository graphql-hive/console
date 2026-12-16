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

export type Project = {
  slug: string;
  type: ProjectType;
  created: Duration;
  /** Left out for a project that reports no usage. */
  traffic?: Traffic;
  /** Schema versions published in a usual week. */
  publishes?: number;
  targets: readonly Target[];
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
