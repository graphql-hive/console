import type { SelectOption } from '@graphql-hive/honeycomb-primitives';
import type { GroupEntry, GroupsBlockLabels } from '../components/blocks/membership/groups-block';
import type {
  InvitationRow,
  InvitationsBlockLabels,
} from '../components/blocks/membership/invitations-block';
import type {
  MemberEntry,
  MembersBlockLabels,
} from '../components/blocks/membership/members-block';
import type { RoleEntry, RolesBlockLabels } from '../components/blocks/membership/roles-block';
import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type { AccessGrant, AccessListLabels } from '../components/forms/access-list/access-list';
import type { RolePermissionGroup } from '../components/forms/role-form/role-form';
import { dataBlockLabels, plural } from './labels';

const organization = 'acme';

type Member = Omit<MemberEntry, 'actions'> & { owner?: boolean };

export const scimMark = (name: string, externalId: string) => ({
  label: 'SCIM',
  tip: `Managed by your identity provider. ${name}’s status and groups come from SCIM, and the groups set the role and access. External ID ${externalId}.`,
});

const google = { icon: 'google-logo', label: 'Signs in with Google' } as const;
const openid = { icon: 'openid-logo', label: 'Signs in with single sign-on' } as const;
const github = { icon: 'github-logo', label: 'Signs in with GitHub' } as const;

/** How a member signs in, by the API's provider. A password has no mark. */
export const signIns: Record<
  string,
  { icon: 'google-logo' | 'openid-logo' | 'github-logo'; label: string } | undefined
> = {
  GOOGLE: google,
  GITHUB: github,
  OIDC: openid,
};

export const membershipMembers: Member[] = [
  {
    id: 'sam',
    name: 'Sam Rivera',
    email: 'sam@example.com',
    signIn: google,
    role: 'Owner',
    access: 'All resources',
    owner: true,
  },
  {
    id: 'nadia',
    name: 'Nadia Okafor',
    email: 'nadia@example.com',
    signIn: github,
    role: 'Admin',
    access: 'All resources',
  },
  {
    id: 'mira',
    name: 'Mira Patel',
    email: 'mira@example.com',
    signIn: google,
    role: 'Schema reviewer',
    access: '2 projects',
  },
  {
    id: 'alex',
    name: 'Alex Chen',
    email: 'alex@example.com',
    signIn: openid,
    scim: scimMark('Alex Chen', '00u1a2b3c4'),
    role: 'Set by groups',
    access: 'platform-team, api-team',
  },
  {
    id: 'tomas',
    name: 'Tomas Novak',
    email: 'tomas@example.com',
    signIn: openid,
    scim: scimMark('Tomas Novak', '00u5d6e7f8'),
    role: 'Set by groups',
    access: 'No groups yet',
  },
  {
    id: 'kim',
    name: 'Kim Larsen',
    email: 'kim@example.com',
    signIn: openid,
    scim: scimMark('Kim Larsen', '00u9g0h1i2'),
    off: { label: 'Disabled' },
    role: 'Disabled',
    access: 'Turned off in your identity provider',
  },
];

/** Two accounts SCIM matched by email that nobody has confirmed yet. */
export const membershipScimMatches: Member[] = [
  {
    id: 'kira',
    name: 'Kira Nowak',
    email: 'kira@example.com',
    signIn: github,
    review: 'SCIM match to review',
    role: 'Admin',
    access: 'All resources',
  },
  {
    id: 'jo',
    name: 'Jo Sato',
    email: 'jo@example.com',
    signIn: google,
    review: 'SCIM match to review',
    role: 'Viewer',
    access: 'All resources',
  },
];

export const membershipStats = (members: number): StatGroupEntry[] => [
  { label: 'Members', value: members, change: '3 managed by SCIM' },
  { label: 'Roles in use', value: 4, change: 'of 5 roles' },
  { label: 'Groups', value: 4, change: 'synced by SCIM' },
  { label: 'Invitations', value: 3, change: 'waiting to be accepted' },
];

export const membershipRoles: Omit<RoleEntry, 'actions'>[] = [
  {
    id: 'admin',
    name: 'Admin',
    tags: ['System'],
    description: 'Full access to all organization resources',
    members: 2,
  },
  {
    id: 'viewer',
    name: 'Viewer',
    tags: ['System', 'SSO default'],
    description: 'Read-only access to all organization resources',
    members: 11,
  },
  {
    id: 'schema-reviewer',
    name: 'Schema reviewer',
    description: 'Approves failed schema checks on the projects it is given',
    members: 4,
  },
  {
    id: 'release-manager',
    name: 'Release manager',
    description: 'Publishes schemas and app deployments',
    members: 0,
  },
  {
    id: 'billing',
    name: 'Billing',
    description: 'Sees usage and invoices, and can change the plan',
    members: 1,
  },
];

/** The roles as a role field offers them. The viewer's own role can't give Billing's permissions. */
export const roleOptions: SelectOption[] = membershipRoles
  .filter(role => role.id !== 'release-manager')
  .map(role =>
    role.id === 'billing'
      ? {
          value: role.id,
          label: role.name,
          description: 'Gives permissions your own role doesn’t have',
          disabled: true,
        }
      : { value: role.id, label: role.name, description: role.description },
  );

export const roleDescription = (id: string | undefined) => {
  const role = membershipRoles.find(entry => entry.id === id);
  return role ? `${role.description}.` : undefined;
};

export const schemaReviewerPermissions: RolePermissionGroup[] = [
  {
    id: 'organization',
    title: 'Organization',
    meta: '1 allowed',
    permissions: [
      {
        id: 'organization:describe',
        title: 'View organization',
        description: 'Member can see the organization. Permission can not be modified.',
        allowed: true,
      },
    ],
  },
  {
    id: 'members',
    title: 'Members',
    meta: '1 allowed',
    permissions: [
      {
        id: 'member:describe',
        title: 'View members',
        description: 'Member can access the organization member overview.',
        allowed: true,
      },
    ],
  },
  {
    id: 'project',
    title: 'Project',
    meta: '1 allowed',
    permissions: [
      {
        id: 'project:describe',
        title: 'View project',
        description: 'Member can access the specified projects.',
        allowed: true,
      },
    ],
  },
  {
    id: 'schema-checks',
    title: 'Schema Checks',
    meta: '1 allowed',
    permissions: [
      {
        id: 'schemaCheck:approve',
        title: 'Approve schema check',
        description: 'Member can approve failed schema checks.',
        allowed: true,
      },
    ],
  },
];

export const membershipGroups: GroupEntry[] = [
  {
    id: 'platform-team',
    name: 'platform-team',
    summary: 'Admin on all resources',
    members: 6,
    roles: [{ id: 'admin', role: 'Admin', scope: 'on all resources' }],
  },
  {
    id: 'api-team',
    name: 'api-team',
    summary: '2 roles',
    members: 14,
    roles: [
      { id: 'schema-reviewer', role: 'Schema reviewer', scope: 'on 2 projects' },
      { id: 'viewer', role: 'Viewer', scope: 'on all resources' },
    ],
  },
  {
    id: 'frontend',
    name: 'frontend',
    summary: 'Viewer on all resources',
    members: 9,
    roles: [{ id: 'viewer', role: 'Viewer', scope: 'on all resources' }],
  },
  { id: 'contractors', name: 'contractors', summary: 'No role yet', members: 3, roles: [] },
];

export const membershipInvitations: Omit<InvitationRow, 'actions'>[] = [
  {
    id: 'tomas',
    email: 'tomas@example.org',
    role: 'Viewer',
    emailStatus: { tone: 'success', label: 'Sent' },
    expires: '3 Dec 2026',
  },
  {
    id: 'priya',
    email: 'priya@example.com',
    role: 'Schema reviewer',
    emailStatus: { tone: 'danger', label: 'Failed, attempt 2 of 5' },
    expires: '2 Dec 2026',
  },
  {
    id: 'noor',
    email: 'noor@example.org',
    role: 'Viewer',
    emailStatus: { tone: 'neutral', label: 'No delivery record' },
    expires: 'Expired',
    expired: true,
  },
];

export const selectedAccess: AccessGrant[] = [
  { id: 'production', path: 'inventory › production', scope: 'users, products' },
  { id: 'staging', path: 'inventory › staging', scope: 'All subgraphs' },
  { id: 'storefront', path: 'storefront-api', scope: 'All targets' },
];

export const accessListLabels: AccessListLabels = {
  list: 'Access',
  empty: 'Nothing selected yet. Add a project, a target or single subgraphs.',
  add: 'Add access',
  edit: path => `Change ${path}`,
  remove: path => `Remove ${path}`,
};

const actions = 'Actions';

export const membersBlockLabels: MembersBlockLabels = {
  ...dataBlockLabels('Members'),
  title: 'Members',
  searchPlaceholder: 'Search by name or email',
  search: 'Search members',
  clearSearch: 'Clear search',
  columns: { member: 'Member', email: 'Email', role: 'Role', access: 'Access', actions },
  actionsFor: name => `Actions for ${name}`,
  noMatch: search => `No members match “${search}”. Try a name or an email address.`,
  errorTitle: 'Couldn’t load members.',
  errorBody:
    'This error was reported automatically to our technical support team. Error ID: 3f9c21ab',
};

export const rolesBlockLabels: RolesBlockLabels = {
  ...dataBlockLabels('Roles'),
  title: 'Roles',
  columns: { role: 'Role', description: 'Description', members: 'Members', actions },
  actionsFor: name => `Actions for ${name}`,
};

export const groupsBlockLabels: GroupsBlockLabels = {
  ...dataBlockLabels('Groups'),
  title: 'Groups',
  searchPlaceholder: 'Search by group name',
  search: 'Search groups',
  clearSearch: 'Clear search',
  columns: { open: 'Roles shown', group: 'Group', roles: 'Roles', members: 'Members' },
  addRole: 'Add a role',
  editRole: (role, group) => `Change ${role} on ${group}`,
  removeRole: (role, group) => `Remove ${role} from ${group}`,
  // Figma draws no search without a match for groups: a stand-in on the members wording.
  noMatch: search => `No groups match “${search}”.`,
  empty: {
    title: 'No groups synced yet',
    body: 'Groups show here once your identity provider sends them over SCIM. Then you give each group a role.',
  },
};

export const invitationsBlockLabels: InvitationsBlockLabels = {
  ...dataBlockLabels('Invitations'),
  title: 'Invitations',
  columns: {
    email: 'Email',
    role: 'Role',
    emailStatus: 'Email status',
    expires: 'Expires',
    actions,
  },
  actionsFor: email => `Actions for ${email}`,
  empty: {
    title: 'No invitations waiting',
    body: 'Invite someone by email and they show here until they accept.',
    action: 'Invite member',
  },
};

/** The wording of Figma's Membership pages and their dialogs. */
export const membership = {
  organization,
  overline: 'Organization',
  invite: 'Invite member',
  newRole: 'New role',
  atAGlance: 'Membership at a glance',
  noPermission: 'You need the Manage members permission to do this.',
  members: {
    title: 'Members',
    lede: `Everyone in ${organization}, the role each has and where it applies. People marked SCIM are managed in your identity provider.`,
    ledeViewOnly: `Everyone in ${organization}, the role each has and where it applies. You can see members but not change them.`,
    count: (shown: number, of: number) =>
      shown === of ? `${of} members` : `${shown} of ${of} members`,
    scimNotice: (matches: number) =>
      `SCIM matched ${matches} members to accounts that already existed. Your identity provider doesn’t manage them until you review each one.`,
    showOnlyThese: 'Show only these',
    onlyScimNotice: (matches: number) =>
      `Showing the ${matches} members SCIM matched to accounts that already existed.`,
    showAll: 'Show all members',
    menu: {
      changeRole: 'Change role…',
      transfer: 'Transfer ownership…',
      remove: `Remove from ${organization}`,
      letScim: 'Let SCIM manage…',
    },
    changeRole: {
      title: (name: string) => `Change ${name}’s role`,
      description: (email: string) =>
        `${email}. The role says what they can do; access says where.`,
      submit: 'Save',
      saved: (name: string) => `${name}’s role changed`,
    },
    remove: {
      title: (name: string) => `Remove ${name} from ${organization}?`,
      body: (email: string) =>
        `${email} stops being a member of ${organization}. To bring them back, invite them again.`,
      submit: 'Remove member',
      done: (name: string) => `${name} removed`,
    },
    letScim: {
      title: (name: string) => `Let SCIM manage ${name}?`,
      body: (email: string, current: string) =>
        `SCIM matched ${email} to this account. After you confirm, your identity provider sets their status, and their groups set their role and access. ${current} stops applying.`,
      willSet: 'What SCIM will set',
      facts: ['Status: Active', 'Groups: platform-team'],
      submit: 'Let SCIM manage',
      done: (name: string) => `SCIM manages ${name}`,
    },
    transfer: {
      title: 'Transfer ownership',
      description:
        'The new owner gets an email and has 24 hours to accept. Until then nothing changes. Afterwards you keep your access, but only the new owner can transfer or delete the organization.',
      owner: 'New owner',
      ownerHelp: `Any member of ${organization}.`,
      confirm: `Type ${organization} to confirm`,
      submit: 'Transfer ownership',
      done: (name: string) => `Ownership transfer sent to ${name}`,
    },
  },
  roleFields: {
    role: 'Role',
    access: 'Access',
    options: { all: 'All resources', selected: 'Selected resources' },
    help: {
      all: `The role’s permissions apply to every project and target in ${organization}, including ones created later.`,
      selected:
        'The role’s permissions apply only to what is listed. A project line covers all of its targets, including ones created later.',
    },
    cancel: 'Cancel',
  },
  roles: {
    title: 'Roles',
    lede: 'A role is a set of permissions. Where it applies is chosen when the role is given to a member, a group or an invitation.',
    count: (roles: number) => `${roles} roles`,
    menu: { view: 'View', edit: 'Edit', delete: 'Delete' },
    view: {
      description: (role: string, members: number) => `${role} ${members} members have this role.`,
      permissions: 'Permissions',
      help: 'Only what this role allows is listed.',
      close: 'Close',
    },
    form: {
      description:
        'A role is a set of permissions. Where they apply is chosen when you give the role to a member or a group.',
      new: {
        title: 'New role',
        submit: 'Create role',
        saved: (name: string) => `${name} created`,
      },
      edit: {
        title: (name: string) => `Edit ${name}`,
        submit: 'Save',
        saved: (name: string) => `${name} saved`,
      },
      progress: 'Progress',
      steps: { details: 'Details', permissions: 'Permissions', review: 'Review' },
      name: 'Name',
      namePlaceholder: 'Schema reviewer',
      nameHelp: 'Capitalized. Not Admin or Viewer.',
      // Figma draws no errors, no dependent permission and no failed save for the role form:
      // stand-ins.
      nameMissing: 'Give the role a name.',
      nameReserved: (name: string) => `${name} is a system role. Pick another name.`,
      needs: (permission: string) => `Needs ${permission}.`,
      failed: 'Couldn’t save the role. Try again.',
      about: 'Description',
      aboutPlaceholder: 'What this role is for',
      none: 'None',
      permissions: 'Permissions',
      permissionsHelp:
        'A permission that depends on another stays off until that one is allowed. Greyed-out permissions are ones your own role can’t give.',
      allowed: (on: number, of: number) => `${on} of ${of} allowed`,
      groupCount: (on: number, of: number) => `${on} of ${of}`,
      cancel: 'Cancel',
      back: 'Back',
      next: 'Next',
    },
    delete: {
      title: (name: string) => `Delete ${name}?`,
      body: 'No members have this role. Deleting it can’t be undone.',
      submit: 'Delete role',
      done: (name: string) => `${name} deleted`,
    },
    // Why a menu row is off, as its second line: short enough for one line of a menu.
    hasMembers: (members: number) => `Give its ${members} members another role first`,
    system: 'System roles can’t be changed',
  },
  groups: {
    title: 'Groups',
    lede: 'Groups come from your identity provider over SCIM. Give a group a role and everyone in it gets that role, where you say.',
    count: (groups: number) => `${groups} groups`,
    addRole: {
      title: (group: string) => `Give ${group} a role`,
      description: (group: string) =>
        `Everyone in ${group} gets this role, now and as people are added to the group.`,
      submit: 'Add role',
      done: (role: string, group: string) => `${group} has the ${role} role`,
    },
    editRole: {
      title: (role: string, group: string) => `Change ${role} on ${group}`,
      submit: 'Save',
    },
    removeRole: {
      title: (role: string, group: string) => `Remove ${role} from ${group}?`,
      body: (group: string, scope: string) =>
        `People in ${group} lose what this role gave them ${scope}, unless another role or group gives it to them.`,
      submit: 'Remove role',
      done: (role: string, group: string) => `${role} removed from ${group}`,
    },
  },
  invitations: {
    title: 'Invitations',
    lede: 'People invited by email who haven’t accepted yet. An invitation works for 7 days, and the person needs a Hive account to accept it.',
    count: (invitations: number) => `${invitations} invitations`,
    menu: { copy: 'Copy invitation link', delete: 'Delete invitation' },
    copied: 'Invitation link copied',
    form: {
      title: 'Invite a member',
      description:
        'They get an email with a link that works for 7 days. They need a Hive account to accept it.',
      email: 'Email',
      emailMissing: 'Enter an email address.',
      submit: 'Send invitation',
      sent: (email: string) => `Invitation sent to ${email}`,
    },
    delete: {
      title: (email: string) => `Delete the invitation for ${email}?`,
      body: 'The link in their email stops working. You can invite them again later.',
      submit: 'Delete invitation',
      done: (email: string) => `Invitation for ${email} deleted`,
    },
  },
};

/** The words of the members, roles, groups and invitations nectar answers. */
export const membershipWords = {
  member: {
    disabled: 'Disabled',
    turnedOff: 'Turned off in your identity provider',
    byGroups: 'Set by groups',
    noGroups: 'No groups yet',
    review: 'SCIM match to review',
    owner: 'Owner',
    everywhere: 'All resources',
    projects: (count: number) => (count === 0 ? 'No projects' : plural(count, 'project')),
  },
  stats: {
    members: 'Members',
    managed: (count: number) => `${count} managed by SCIM`,
    rolesInUse: 'Roles in use',
    ofRoles: (count: number) => `of ${plural(count, 'role')}`,
    groups: 'Groups',
    noneSynced: 'none synced',
    synced: 'synced by SCIM',
    invitations: 'Invitations',
    waiting: 'waiting to be accepted',
  },
  roleTags: { system: 'System', ssoDefault: 'SSO default' },
  scope: {
    everywhere: 'on all resources',
    projects: (count: number) => `on ${plural(count, 'project')}`,
  },
  groupRoles: {
    none: 'No role yet',
    one: (role: string, scope: string) => `${role} ${scope}`,
    many: (count: number) => `${count} roles`,
  },
  delivery: {
    none: 'No delivery record',
    sent: 'Sent',
    failed: (attempt: number, of: number) => `Failed, attempt ${attempt} of ${of}`,
  },
};
