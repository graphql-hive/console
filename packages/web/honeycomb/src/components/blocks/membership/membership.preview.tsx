import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { filterRowLabels } from '../../../fixtures/labels';
import {
  groupsBlockLabels,
  invitationsBlockLabels,
  membersBlockLabels,
  membership,
  membershipGroups,
  membershipInvitations,
  membershipMembers,
  membershipRoles,
  membershipScimMatches,
  rolesBlockLabels,
} from '../../../fixtures/membership';
import { GroupsBlock } from './groups-block';
import { InvitationsBlock } from './invitations-block';
import { MembersBlock } from './members-block';
import { RolesBlock } from './roles-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Membership';

const noop = () => {};
const states = ['populated', 'loading', 'error'] as const;
const row = [{ id: 'one', label: 'An action', onSelect: noop }];

function HeldMembers({
  state,
  scim,
}: {
  state: (typeof states)[number];
  scim: boolean;
}): ReactElement {
  const [search, setSearch] = useState('');
  const everyone = [...(scim ? membershipScimMatches : []), ...membershipMembers];
  const shown = everyone.filter(member => member.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <MembersBlock
      state={state}
      members={shown.map(({ owner, ...member }) => ({
        ...member,
        actions: owner || member.scim ? undefined : row,
      }))}
      count={membership.members.count(shown.length, everyone.length)}
      search={search}
      onSearchChange={setSearch}
      filters={{ labels: filterRowLabels, filters: [] }}
      notice={
        scim
          ? {
              message: membership.members.scimNotice(2),
              link: { label: membership.members.showOnlyThese, onClick: noop },
            }
          : undefined
      }
      onRetry={noop}
      labels={membersBlockLabels}
    />
  );
}

/** Figma's Members block: member, provisioned, disabled and needs review rows. Search for a name nobody has for the no-match message. */
export const Members = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'populated' },
    scimMatches: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <HeldMembers state={values.state} scim={values.scimMatches} />
    </div>
  ),
});

/** Figma's Roles block: custom, system and system default rows. */
export const Roles = createPreview({
  controls: defineControls({ state: { type: 'radio', options: states, default: 'populated' } }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <RolesBlock
        state={values.state}
        roles={membershipRoles.map(role => ({ ...role, actions: row }))}
        count={membership.roles.count(membershipRoles.length)}
        onRetry={noop}
        labels={rolesBlockLabels}
      />
    </div>
  ),
});

const groupStates = ['populated', 'empty', 'loading', 'error'] as const;

function HeldGroups({
  state,
  viewOnly,
}: {
  state: (typeof groupStates)[number];
  viewOnly: boolean;
}): ReactElement {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<readonly string[]>(['api-team']);
  const shown =
    state === 'empty' ? [] : membershipGroups.filter(group => group.name.includes(search));
  return (
    <GroupsBlock
      state={state}
      groups={shown}
      count={membership.groups.count(shown.length)}
      search={search}
      onSearchChange={setSearch}
      open={open}
      onOpenChange={setOpen}
      onAddRole={viewOnly ? undefined : noop}
      onEditRole={viewOnly ? undefined : noop}
      onRemoveRole={viewOnly ? undefined : noop}
      onRetry={noop}
      labels={groupsBlockLabels}
    />
  );
}

/** Figma's Groups block. A row opens the roles the group gives its members. */
export const Groups = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: groupStates, default: 'populated' },
    viewOnly: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <HeldGroups {...values} />
    </div>
  ),
});

/** Figma's Invitations block. The expired row is a stand-in: Figma draws none. */
export const Invitations = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: groupStates, default: 'populated' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <InvitationsBlock
        state={values.state}
        invitations={
          values.state === 'empty'
            ? []
            : membershipInvitations.map(invitation => ({ ...invitation, actions: row }))
        }
        count={membership.invitations.count(values.state === 'empty' ? 0 : 3)}
        onInvite={noop}
        onRetry={noop}
        labels={invitationsBlockLabels}
      />
    </div>
  ),
});
