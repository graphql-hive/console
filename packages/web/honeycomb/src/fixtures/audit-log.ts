import type {
  AuditLogBlockLabels,
  AuditLogEvent,
} from '../components/blocks/audit-log/audit-log-block';
import { dataBlockLabels } from './labels';

export const auditLogBlockLabels: AuditLogBlockLabels = {
  ...dataBlockLabels('Audit log'),
  // Figma draws no couldn't-load state for the Audit log: a stand-in.
  error: 'Couldn’t load the audit log.',
  title: 'Audit log',
  columns: { when: 'When', event: 'Event', details: 'Details', who: 'Who', ip: 'IP address' },
  noMatch: 'No events match these filters.',
  loadMore: 'Load more',
};

/** The wording of Figma's Audit log page around the block. */
export const auditLogPage = {
  overline: 'Activity',
  title: 'Audit log',
  lede: (organization: string) => `Every recorded change to ${organization}, kept for one year.`,
  export: 'Export',
  count: (shown: number) => `Showing the latest ${shown}`,
  range: { name: 'Date range', value: 'Last 7 days' },
  eventFilter: { name: 'Event', value: 'Role deleted' },
  exported: 'Export started. We’ll email you the link.',
  // Figma hides the page from people who can't export and draws no such state: a stand-in.
  noAccess: {
    title: 'Audit log',
    message:
      'You need the Export audit log permission to see this organization’s audit log. An organization admin can add it to your role.',
  },
};

type Row = [
  when: string,
  event: string,
  type: string,
  details: string,
  who: string,
  ip: string,
  facts: [project: string, target: string, from: string, to: string],
];

const dash = '-';

const rows: Row[] = [
  [
    'Today 14:20',
    'Composition version changed',
    'TARGET_COMPOSITION_VERSION_UPDATED',
    'storefront-api / staging, Composition 1 to 2',
    'mira@acme.example',
    '203.0.113.24',
    ['storefront-api', 'staging', 'Composition 1', 'Composition 2'],
  ],
  [
    'Today 14:02',
    'Schema version promoted',
    'SCHEMA_VERSION_PROMOTED',
    'storefront-api, staging to production',
    'kai@acme.example',
    '203.0.113.8',
    ['storefront-api', 'production', 'staging', 'production'],
  ],
  [
    'Today 11:37',
    'Access token created',
    'ACCESS_TOKEN_CREATED',
    'ci-publish, 3 permissions',
    'lena@acme.example',
    '198.51.100.17',
    [dash, dash, dash, 'ci-publish'],
  ],
  [
    'Today 09:12',
    'Member invited',
    'MEMBER_INVITED',
    'noor@acme.example as Viewer',
    'lena@acme.example',
    '198.51.100.17',
    [dash, dash, dash, 'Viewer'],
  ],
  [
    'Yesterday 17:48',
    'Role deleted',
    'ROLE_DELETED',
    'Contractor',
    'sam@acme.example',
    '192.0.2.61',
    [dash, dash, 'Contractor', dash],
  ],
  [
    'Yesterday 16:20',
    'Member joined',
    'MEMBER_JOINED',
    'kai@acme.example as Developer',
    'kai@acme.example',
    '203.0.113.8',
    [dash, dash, dash, 'Developer'],
  ],
  [
    'Yesterday 10:05',
    'Target created',
    'TARGET_CREATED',
    'checkout-api / canary',
    'mira@acme.example',
    '203.0.113.24',
    ['checkout-api', 'canary', dash, dash],
  ],
  [
    '6 Dec 15:31',
    'Policy changed',
    'SCHEMA_POLICY_UPDATED',
    'require-description, Warning to Error',
    'sam@acme.example',
    '192.0.2.61',
    [dash, dash, 'Warning', 'Error'],
  ],
  [
    '5 Dec 13:02',
    'Project slug changed',
    'PROJECT_SLUG_UPDATED',
    'storefront to storefront-api',
    'lena@acme.example',
    '198.51.100.17',
    ['storefront-api', dash, 'storefront', 'storefront-api'],
  ],
  [
    '4 Dec 08:44',
    'Single sign-on enabled',
    'OIDC_INTEGRATION_CREATED',
    'Okta',
    'sam@acme.example',
    '192.0.2.61',
    [dash, dash, dash, 'Okta'],
  ],
];

// The list's short day as the details spell it out: "Today 14:20" is "9 Dec 2026, 14:20:09 UTC".
const fullTime = (when: string) => {
  const at = when.lastIndexOf(' ');
  const day = { Today: '9 Dec', Yesterday: '8 Dec' }[when.slice(0, at)] ?? when.slice(0, at);
  return `${day} 2026, ${when.slice(at + 1)}:09 UTC`;
};

export const auditLogEvents: AuditLogEvent[] = rows.map(
  ([when, event, type, details, who, ip, [project, target, from, to]], index) => ({
    id: `event-${index + 1}`,
    when,
    event,
    details,
    who,
    ip,
    facts: [
      [
        { label: 'Project', value: project },
        { label: 'Target', value: target },
        { label: 'From', value: from },
        { label: 'To', value: to },
      ],
      [
        { label: 'Time', value: fullTime(when) },
        { label: 'Event type', value: type, kind: 'code' },
        { label: 'Event ID', value: `4c0f7a1e-92d${index + 3}`, kind: 'code' },
        { label: 'Browser', value: 'Firefox 145, macOS' },
      ],
    ],
  }),
);

/** Older events, for Load more. */
export const auditLogOlder: AuditLogEvent[] = auditLogEvents.slice(4).map(event => ({
  ...event,
  id: `older-${event.id}`,
  when: event.when.replace(/^(Yesterday|\d+ Dec)/, '2 Dec'),
}));

/** The words of the events nectar answers: how an event type is spelled and what its facts are called. */
export const auditLogWords = {
  none: '-',
  spelled: { oidc: 'OIDC', scim: 'SCIM', cdn: 'CDN', graphql: 'GraphQL' } as Record<string, string>,
  facts: {
    project: 'Project',
    target: 'Target',
    from: 'From',
    to: 'To',
    time: 'Time',
    fullTime: (date: string, time: string, seconds: string) => `${date}, ${time}:${seconds} UTC`,
    eventType: 'Event type',
    eventId: 'Event ID',
    browser: 'Browser',
  },
};
