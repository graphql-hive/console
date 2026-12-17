/**
 * What nectar answers, feature by feature. A `shipped` feature is in the API. An `in-flight` one is
 * drawn in the redesign and not in the API yet: its fields are in `schema/extensions.graphql.ts`,
 * each marked `@inFlight` with the feature's name, and they are refused when the feature is off.
 */
export const features = {
  activity: {
    state: 'in-flight',
    about:
      "An organization's feed of what happened to its schemas, alerts and members, what needs someone now, and what each member has seen.",
  },
  auditLog: {
    state: 'in-flight',
    about:
      'Reading the audit log a page at a time, with filters. The API only exports it as a file.',
  },
  pins: {
    state: 'in-flight',
    about:
      'Pages a member keeps at hand in one organization, loose or in named groups. Personal, never shared.',
  },
  dashboard: {
    state: 'in-flight',
    about:
      "The organization's home: each member's own layout of blocks over a default, and the organization-wide usage its blocks show.",
  },
  organizationChannels: {
    state: 'in-flight',
    about:
      'Notification channels kept on the organization, each for every project or for chosen ones. The API keeps them on a project.',
  },
  ownershipTransfer: {
    state: 'in-flight',
    about:
      "The owner's side of handing an organization over: who was asked, until when, and taking it back.",
  },
  latencyDistribution: {
    state: 'in-flight',
    about: 'How many requests fell in each band of response time, in all and over time.',
  },
  supportTicketAuthors: {
    state: 'in-flight',
    about: 'Who opened a support ticket and who wrote each message in it.',
  },
  contractEditing: {
    state: 'in-flight',
    about: "Changing a contract's tags. The API can only make and delete one.",
  },
  listTotals: {
    state: 'in-flight',
    about: 'How many there are in all, on the lists that only give a page.',
  },
  targetCreatedAt: { state: 'in-flight', about: 'When a target was made.' },
  projectCheckSummary: {
    state: 'in-flight',
    about: "A project's schema checks counted across its targets.",
  },
  viewerPreferences: {
    state: 'in-flight',
    about:
      'What a person set for themselves: when the bell shows, which kinds of activity they see, and what they hid.',
  },
  invitationDetails: {
    state: 'in-flight',
    about: 'What an invitation is for, and why one cannot be accepted.',
  },
  compositionVersions: {
    state: 'in-flight',
    about:
      'Named versions of Hive’s composition library: what a project and each target compose on, when they move, and a report of what the newest version changes.',
  },
  retirementVerdict: {
    state: 'in-flight',
    about:
      'Whether an app deployment could be retired now, by the protection settings, without trying to.',
  },
} as const satisfies Record<string, { state: 'shipped' | 'in-flight'; about: string }>;

export type Feature = keyof typeof features;

export const inFlight = (Object.keys(features) as Feature[]).filter(
  name => features[name].state === 'in-flight',
);
