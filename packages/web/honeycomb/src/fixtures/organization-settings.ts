import type { JoiningRule } from '../components/blocks/single-sign-on/joining-block';
import type { ScimBlockLabels, ScimDecision } from '../components/blocks/single-sign-on/scim-block';
import type {
  VerifiedDomain,
  VerifiedDomainsBlockLabels,
} from '../components/blocks/single-sign-on/verified-domains-block';
import { plural } from './labels';
import { settingsOrganization as org } from './settings';

/** What the transfer form says about a member and about a transfer that waits. */
export const transferWords = {
  option: (name: string, email: string) => `${name} · ${email}`,
  expires: (day: string, time: string) => `${day} at ${time}`,
};

/** What Single sign-on says about a domain and about what SCIM has synced. */
export const ssoWords = {
  verified: { tone: 'success', label: 'Verified' },
  pending: { tone: 'warning', label: 'Pending' },
  scim: {
    accounts: 'Who has an account',
    groups: 'Groups',
    roles: 'Roles and resources',
    users: (count: number) => `Synced, ${plural(count, 'user')}`,
    groupsSynced: (count: number) => `Synced, ${plural(count, 'group')}`,
    assigned: 'Assigned through groups',
  },
} as const;

const failed = 'Couldn’t load organization settings. Nothing was changed.';

/** The wording of the three organization Settings pages and their dialogs. */
export const organizationSettings = {
  organization: org,
  id: '7c1f0c5e-2b6a-4d0e-9a41-3f8e2d5b6a90',
  overline: 'Organization settings',
  failed,
  retry: 'Try again',
  cancel: 'Cancel',
  general: {
    title: 'General',
    lede: `What ${org} is called, what it connects to, and who owns it.`,
    slugSaved: 'Slug saved',
    transferSent: (name: string) => `Ownership transfer sent to ${name}`,
    pending: (name: string, email: string, expires: string) =>
      `Waiting for ${name} (${email}) to accept. The request expires on ${expires}. Until they accept, you are still the owner.`,
    // Figma draws no confirmation for Cancel transfer: a stand-in.
    cancelTransfer: {
      title: 'Cancel the transfer?',
      body: 'Mira Patel can no longer accept it. You stay the owner.',
      bodyFor: (name: string) => `${name} can no longer accept it. You stay the owner.`,
      cancel: 'Keep it',
      submit: 'Cancel transfer',
      done: 'Transfer canceled',
    },
    delete: {
      title: `Delete ${org}?`,
      body: 'This deletes 4 projects and 11 targets, with every schema version and all usage data. Tokens stop working at once. It can’t be undone.',
      confirm: `Type ${org} to confirm`,
      submit: 'Delete organization',
      done: `${org} deleted`,
    },
    leave: {
      title: `Leave ${org}?`,
      body: `You lose access to ${org} and everything in it. To come back, an admin has to invite you again.`,
      submit: 'Leave organization',
      done: `You left ${org}`,
    },
  },
  integrations: {
    title: 'Integrations',
    lede: `Services connected to ${org}. A connection is shared by every project.`,
    connected: (service: string) => `${service} connected`,
    // The API says which repositories, not who connected them or when.
    gitHub: (repositories: number) =>
      `Hive can report checks on ${repositories} ${repositories === 1 ? 'repository' : 'repositories'} in the ${org} GitHub organization.`,
    // Figma draws no confirmation for disconnecting: a stand-in.
    disconnect: {
      title: (service: string) => `Disconnect ${service}?`,
      body: {
        GitHub: 'Schema checks stop reporting on pull requests and commits in every project.',
        Slack: 'Notification channels that post to Slack stop delivering.',
      },
      submit: (service: string) => `Disconnect ${service}`,
      done: (service: string) => `${service} disconnected`,
    },
  },
  singleSignOn: {
    title: 'Single sign-on',
    lede: `How members of ${org} sign in, and how their accounts are created.`,
    // Figma hides the page without the permission: a stand-in that names it.
    noAccess:
      'You need the Manage OpenID Connect integration permission to see single sign-on. An organization admin can add it to your role.',
    saved: 'Saved',
    through: (host: string) =>
      `OpenID Connect, through ${host}. Give these two addresses to your identity provider.`,
    receiving: (host: string) => `Receiving from ${host}`,
    form: {
      connect: {
        title: 'Connect a provider',
        description:
          'Any OpenID Connect provider works. Create an application there first, then paste its details here.',
        submit: 'Connect provider',
        done: 'Provider connected',
      },
      // Figma draws Edit provider only as a button: the Connect form with its values, as a stand-in.
      edit: {
        title: 'Edit provider',
        description:
          'Changes apply to the next sign-in. Leave the client secret empty to keep the one in use.',
        submit: 'Save provider',
        done: 'Provider saved',
      },
      metadata: 'Metadata URL',
      metadataHelp: 'Optional. Fills the three endpoints below.',
      authorization: 'Authorization endpoint',
      token: 'Token endpoint',
      userinfo: 'Userinfo endpoint',
      clientId: 'Client ID',
      clientSecret: 'Client secret',
      failed: 'Couldn’t reach the provider. Check the endpoints and try again.',
    },
    // Figma draws no confirmation for disconnecting: a stand-in.
    disconnect: {
      title: 'Disconnect the provider?',
      body: 'Members can no longer sign in through acme.okta.com. Verified domains and joining rules stop applying.',
      submit: 'Disconnect',
      done: 'Provider disconnected',
    },
  },
};

export const providerValues = {
  metadata: 'https://acme.okta.com/.well-known/openid-configuration',
  authorization: 'https://acme.okta.com/oauth2/v1/authorize',
  token: 'https://acme.okta.com/oauth2/v1/token',
  userinfo: 'https://acme.okta.com/oauth2/v1/userinfo',
  clientId: '0oa9x2kq7LmW4tR5d7',
};

export const verifiedDomainsLabels: VerifiedDomainsBlockLabels = {
  title: 'Verified domains',
  description: 'Members with an email on a verified domain skip email confirmation.',
  columns: { domain: 'Domain', status: 'Status', action: 'Actions' },
  add: 'Add domain',
  require: {
    title: 'Require single sign-on on verified domains',
    description: 'Other ways of signing in stop working for these domains.',
  },
};

const noop = () => {};

export const verifiedDomains: VerifiedDomain[] = [
  {
    id: 'example.com',
    domain: 'example.com',
    status: { tone: 'success', label: 'Verified' },
    action: { label: 'Manage', onClick: noop },
  },
  {
    id: 'example.org',
    domain: 'example.org',
    status: { tone: 'warning', label: 'Pending' },
    action: { label: 'Verify', onClick: noop },
  },
];

export const joiningLabels = {
  title: 'Joining',
  description: 'Who can become a member through single sign-on, and what they get.',
};

export const joiningRules: JoiningRule[] = [
  {
    id: 'sso-only',
    title: 'Only single sign-on accounts can join',
    description:
      'New members must sign in through the provider. Existing members keep their access.',
    on: true,
  },
  {
    id: 'require-sso',
    title: `Require single sign-on to open ${org}`,
    description: 'Members without a single sign-on account lose access.',
    on: false,
  },
  {
    id: 'invited-only',
    title: 'Only invited people can join',
    description: 'Signing in through the provider is not enough; an invitation is needed too.',
    on: false,
  },
];

export const defaultRoleField = {
  label: 'Default role',
  help: 'Given to everyone who joins through single sign-on, on all projects.',
};

export const scimLabels: ScimBlockLabels = {
  title: 'Provisioning with SCIM',
  description:
    'Your identity provider creates, updates and removes accounts and groups. It authenticates with an access token that has the Provision users and groups permission.',
  baseUrl: 'SCIM base URL',
  require: {
    title: 'Require SCIM provisioning',
    description: `Only accounts your identity provider has provisioned can open ${org}. The owner is not affected.`,
  },
  columns: { what: 'What SCIM decides', now: 'Now' },
};

export const scimBlock = {
  status: { tone: 'success' as const, label: 'Receiving from acme.okta.com' },
  baseUrl: 'https://app.graphql-hive.com/scim/v2',
  link: 'Membership, Groups',
};

export const scimDecisions: ScimDecision[] = [
  { id: 'accounts', what: 'Who has an account', now: 'Synced, 42 users' },
  { id: 'groups', what: 'Groups', now: 'Synced, 6 groups' },
  { id: 'roles', what: 'Roles and resources', now: 'Assigned through groups' },
];
