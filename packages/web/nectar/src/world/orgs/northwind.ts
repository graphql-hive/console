import { admin, viewer } from '../roles';
import type { Organization, Role } from '../types';
import { project, small } from './helpers';

const member: Role = {
  name: 'Member',
  description: 'Reads everything and works in the Lab',
  permissions: [...viewer.permissions, 'laboratory:modify', 'schemaProposal:describe'],
};

const platformEngineer: Role = {
  name: 'Platform engineer',
  description: 'Runs the registry: publishes, approves checks and manages targets',
  permissions: [
    ...member.permissions,
    'schemaCheck:create',
    'schemaCheck:approve',
    'schemaVersion:publish',
    'target:create',
    'target:modifySettings',
    'alert:modify',
    'cdnAccessToken:modify',
  ],
};

const auditor: Role = {
  name: 'Auditor',
  description: 'Reads members and exports the audit log',
  permissions: ['organization:describe', 'member:describe', 'auditLog:export'],
};

/**
 * A company that signs in through its own identity provider, which also keeps most of its members
 * and their groups. The viewer is an ordinary member here, with a year of usage to look back on.
 */
export const northwind: Organization = {
  slug: 'northwind',
  plan: 'ENTERPRISE',
  tracing: true,
  scim: true,
  roles: [admin, viewer, member, platformEngineer, auditor],
  audit: [
    // The identity provider made the group, so nobody is named.
    { ago: { days: 9 }, type: 'SCIM_GROUP_CREATED', metadata: { externalId: 'interns' } },
    {
      ago: { weeks: 8 },
      type: 'OIDC_INTEGRATION_UPDATED',
      by: 'ines',
      metadata: { updatedFields: '{"additionalScopes":["groups"]}' },
    },
    { ago: { weeks: 12 }, type: 'ROLE_CREATED', by: 'ines', metadata: { roleName: 'Auditor' } },
  ],
  viewAs: [
    { person: 'ines', shows: 'Owner' },
    { person: 'sam', shows: 'One project only' },
    { person: 'rafael', shows: 'Managed by SCIM, through the Platform group' },
    { person: 'omar', shows: 'Managed by SCIM, one project through a group' },
    { person: 'greta', shows: 'Managed by SCIM, two roles through a group' },
    { person: 'chidi', shows: 'Not yet confirmed for SCIM, so on their own role' },
    { person: 'petra', shows: 'Turned off by the identity provider' },
  ],
  members: [
    { person: 'ines', role: 'Admin', owner: true, providers: ['OIDC'] },
    { person: 'sam', role: 'Member', assigned: [{ project: 'orders' }] },
    { person: 'rafael', role: 'Platform engineer', providers: ['OIDC'] },
    { person: 'yuki', role: 'Platform engineer', providers: ['OIDC'] },
    {
      person: 'omar',
      role: 'Member',
      providers: ['OIDC'],
      assigned: [{ project: 'shipping', targets: ['production'] }],
    },
    { person: 'greta', role: 'Auditor', providers: ['OIDC'] },
    // Had an account before the provider listed her, which nobody has confirmed yet.
    { person: 'chidi', role: 'Member', providers: ['USERNAME_PASSWORD', 'OIDC'] },
    // Turned off at the provider, so the account can no longer sign in.
    { person: 'petra', role: 'Viewer', providers: ['OIDC'] },
  ],
  invitations: [{ email: 'contractor@freight.example', role: 'Viewer', sent: { days: 6 } }],
  integrations: { slack: true },
  sso: {
    clientId: 'northwind-registry',
    secretEnding: 'q7Lm',
    tokenEndpoint: 'https://id.northwind.example/oauth2/v1/token',
    userinfoEndpoint: 'https://id.northwind.example/oauth2/v1/userinfo',
    authorizationEndpoint: 'https://id.northwind.example/oauth2/v1/authorize',
    additionalScopes: ['groups'],
    joinOnly: true,
    requireInvitation: true,
    verifiedDomainsRequired: true,
    defaultRole: 'Member',
    domains: [
      { name: 'northwind.example', registered: { weeks: 60 }, verified: { weeks: 60 } },
      { name: 'northwind-freight.example', registered: { days: 2 } },
    ],
  },
  groups: [
    {
      name: 'Platform',
      created: { weeks: 58 },
      members: ['rafael', 'yuki'],
      mappings: [{ role: 'Platform engineer' }],
    },
    {
      name: 'Shipping team',
      created: { weeks: 31 },
      members: ['omar', 'chidi'],
      mappings: [{ role: 'Member', assigned: [{ project: 'shipping' }] }],
    },
    {
      name: 'Compliance',
      created: { weeks: 12 },
      members: ['greta'],
      mappings: [{ role: 'Auditor' }, { role: 'Viewer' }],
    },
    { name: 'Interns', created: { days: 9 }, members: [], mappings: [] },
  ],
  policy: {
    updated: { weeks: 30 },
    allowOverrides: false,
    rules: [
      { rule: 'require-description', severity: 'ERROR', options: { types: true } },
      { rule: 'require-deprecation-reason', severity: 'ERROR' },
    ],
  },
  tickets: [
    {
      number: 5102,
      by: 'ines',
      subject: 'Add a second verified domain',
      description:
        'We bought northwind-freight.example and want its addresses to sign in through our provider too. The DNS record is in, but the domain still shows as waiting.',
      priority: 'NORMAL',
      opened: { days: 2 },
      replies: [
        {
          ago: { days: 1, hours: 20 },
          fromSupport: true,
          body: 'DNS changes can take up to 48 hours to reach us. We will check again tomorrow and let you know.',
        },
      ],
    },
  ],
  projects: [
    {
      ...small(project('orders', 'FEDERATION', { weeks: 140 }, 9_600_000, 'up', 12), 'order', [
        'status: String!',
        'total: Int!',
        'placedAt: String!',
      ]),
      traffic: { weekly: 9_600_000, trend: 'up', traced: 0.002 },
    },
    small(project('shipping', 'SINGLE', { weeks: 96 }, 2_100_000, 'steady', 4), 'shipment', [
      'carrier: String!',
      'trackingCode: String!',
      'delivered: Boolean!',
    ]),
  ],
};
