import type { ReactElement, ReactNode } from 'react';
import { Button, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../block-message/block-message';
import { membersStyles } from './members.css';

export type InvitationEntry = {
  email: string;
  /** The role the person is invited to: "Viewer". */
  role: ReactNode;
  /** Where the invitation stands: "expires in 4 days". */
  status: ReactNode;
  /** `warning` for an invitation that expired, `danger` for one whose email did not arrive. */
  tone?: 'neutral' | 'warning' | 'danger';
  /** The button at the end of the row, such as Resend. Disable it for someone who can't manage members. */
  action?: Omit<ButtonAction, 'variant' | 'icon'>;
};

export type MembersProps = {
  /** How many members the organization has, already formatted. */
  count: ReactNode;
  /** One sentence on their roles: "2 admins, 4 viewers, 6 in custom roles." */
  roles?: ReactNode;
  /** The heading over the invitations: "Pending invitations". */
  invitationsLabel: string;
  /** The invitations still waiting, as many as the block has room for. */
  invitations: readonly InvitationEntry[];
  /** What to say when none are waiting: "No invitations waiting." */
  empty?: ReactNode;
  /** A line after the invitations for the ones not shown: "+ 4 more in Members". */
  more?: ReactNode;
  /** A last line, such as why the buttons are disabled. */
  footnote?: ReactNode;
};

function MembersItem({
  email,
  role,
  status,
  tone = 'neutral',
  action,
}: InvitationEntry): ReactElement {
  return (
    <li className={membersStyles.invitation}>
      <div className={membersStyles.text}>
        <span className={membersStyles.email}>{email}</span>
        <span className={membersStyles.detail}>
          {role} · <span className={membersStyles.status[tone]}>{status}</span>
        </span>
      </div>
      {action ? (
        <span className={membersStyles.action}>
          <Button
            variant="ghost"
            size="sm"
            disabled={action.disabled}
            onClick={() => action.onClick()}
          >
            {action.label}
          </Button>
        </span>
      ) : null}
    </li>
  );
}

/** The members of an organization as a count and a line on their roles, then the invitations still waiting. */
export function Members({
  count,
  roles,
  invitationsLabel,
  invitations,
  empty,
  more,
  footnote,
}: MembersProps): ReactElement {
  return (
    <div className={membersStyles.root}>
      <div className={membersStyles.summary}>
        <span className={membersStyles.count}>{count}</span>
        {roles ? <span className={membersStyles.roles}>{roles}</span> : null}
      </div>
      <div className={membersStyles.invitations}>
        <h4 className={membersStyles.quiet}>{invitationsLabel}</h4>
        {invitations.length === 0 ? (
          empty ? (
            <BlockMessage kind="empty" icon={false}>
              {empty}
            </BlockMessage>
          ) : null
        ) : (
          <ul aria-label={invitationsLabel} className={membersStyles.list}>
            {invitations.map(invitation => (
              <MembersItem key={invitation.email} {...invitation} />
            ))}
          </ul>
        )}
        {more ? <span className={membersStyles.quiet}>{more}</span> : null}
        {footnote ? <span className={membersStyles.quiet}>{footnote}</span> : null}
      </div>
    </div>
  );
}
