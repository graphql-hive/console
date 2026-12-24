import { hash, idOf, nextOf } from './ids';
import type { Duration, Invitation } from './types';
import type { MemberNode, OrganizationNode } from './world';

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
  sent = false,
): InvitationNode => {
  // One sent in the session is numbered, so inviting an address again gives a new id and code.
  const key = sent
    ? `${organization.id}/${data.email}/${nextOf('membership-invited')}`
    : `${organization.data.slug}/${data.email}`;
  return {
    id: idOf('invitation', key),
    organization,
    data,
    code: [1, 2, 3].map(seed => hash(key, seed).toString(36)).join(''),
  };
};

/** An owner's standing request that a member take the organization over. */
/** The API lets a member answer for a day. */
export const transferDays = 1;

export type TransferNode = { to: MemberNode; code: string; asked: Duration };

const transfers = new WeakMap<OrganizationNode, { asked?: TransferNode }>();

const transferCode = (organization: OrganizationNode, to: MemberNode, count: number) =>
  [1, 2].map(seed => hash(`${organization.id}/${to.id}/${count}`, seed).toString(36)).join('');

export function transferOf(
  organization: OrganizationNode,
  members: readonly MemberNode[],
): TransferNode | undefined {
  let held = transfers.get(organization);
  if (!held) {
    const written = organization.data.transfer;
    const to = written && members.find(member => member.data.person === written.to);
    held = { asked: to && { to, code: written.code, asked: written.asked ?? {} } };
    transfers.set(organization, held);
  }
  return held.asked;
}

/** Asks a member to take the organization over, in place of whoever was asked before. */
export function askTransfer(organization: OrganizationNode, to: MemberNode): TransferNode {
  const transfer = {
    to,
    code: transferCode(organization, to, nextOf('membership-asked')),
    asked: {},
  };
  transfers.set(organization, { asked: transfer });
  return transfer;
}

/** Takes back what was asked of a member who is leaving, so nobody outside can take over. */
export function dropTransferTo(member: MemberNode, members: readonly MemberNode[]): void {
  if (transferOf(member.organization, members)?.to === member) {
    transfers.set(member.organization, {});
  }
}

export const endTransfer = (organization: OrganizationNode): void => {
  transfers.set(organization, {});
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
