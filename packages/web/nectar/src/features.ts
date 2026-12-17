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
} as const satisfies Record<string, { state: 'shipped' | 'in-flight'; about: string }>;

export type Feature = keyof typeof features;

export const inFlight = (Object.keys(features) as Feature[]).filter(
  name => features[name].state === 'in-flight',
);
