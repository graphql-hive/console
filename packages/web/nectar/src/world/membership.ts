import { hash, idOf } from './ids';
import type { Invitation } from './types';
import type { OrganizationNode } from './world';

export type InvitationNode = {
  id: string;
  organization: OrganizationNode;
  data: Invitation;
  /** What the link in the email carries. */
  code: string;
};

/** How long an invitation can be accepted for. */
export const invitationDays = 7;

export const invitationNode = (
  organization: OrganizationNode,
  data: Invitation,
): InvitationNode => {
  const key = `${organization.data.slug}/${data.email}`;
  return {
    id: idOf('invitation', key),
    organization,
    data,
    code: [1, 2, 3].map(seed => hash(key, seed).toString(36)).join(''),
  };
};

const held = new WeakMap<OrganizationNode, InvitationNode[]>();

/** An organization's waiting invitations, newest first, as a list a mutation can change. */
export function invitationsOf(organization: OrganizationNode): InvitationNode[] {
  let invitations = held.get(organization);
  if (!invitations) {
    invitations = (organization.data.invitations ?? []).map(data =>
      invitationNode(organization, data),
    );
    held.set(organization, invitations);
  }
  return invitations;
}
