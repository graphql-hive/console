import type { ReactElement, ReactNode } from 'react';
import type { MenuItems, StatusProps } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { DataBlock, type DataBlockLabels, type DataBlockOptions } from '../block/data-block';

export type InvitationRow = {
  id: string;
  email: string;
  role: string;
  /** How the email went: "Sent", "Failed, attempt 2 of 5", "No delivery record". */
  emailStatus: { tone?: StatusProps['tone']; label: string };
  /** The day the link stops working, or the word for one that already has. */
  expires: string;
  /** The link no longer works. The row is quiet. */
  expired?: boolean;
  /** Copy invitation link and Delete invitation, behind the row's "more" button. */
  actions?: MenuItems;
};

export type InvitationsBlockLabels = DataBlockLabels & {
  /** The block's name while there is no count to show: "Invitations". */
  title: string;
  columns: { email: string; role: string; emailStatus: string; expires: string; actions: string };
  /** Names a row's "more" button: `email => "Actions for tomas@example.org"`. */
  actionsFor: (email: string) => string;
  /** Nobody is waiting to accept. `action` is left out for a viewer who can't invite. */
  empty: { title: string; body: ReactNode; action?: string };
};

export type InvitationsBlockProps = DataBlockOptions & {
  /** `empty` is an organization with no invitation waiting. */
  state?: 'populated' | 'empty' | 'loading' | 'error';
  invitations: readonly InvitationRow[];
  /** The block's head: "3 invitations". */
  count?: string;
  /** Opens the invite form, from the empty state. */
  onInvite?: () => void;
  labels: InvitationsBlockLabels;
};

/** The invitations nobody has accepted yet: who, with which role, how the email went, until when. */
export function InvitationsBlock({
  state = 'populated',
  invitations,
  count,
  onInvite,
  labels,
  variant = 'panel',
  ...block
}: InvitationsBlockProps): ReactElement {
  const quiet = (invitation: InvitationRow) => (invitation.expired ? 'tertiary' : 'secondary');
  const columns: TableColumn<InvitationRow>[] = [
    {
      key: 'email',
      header: labels.columns.email,
      font: 'interface',
      tone: invitation => (invitation.expired ? 'tertiary' : 'primary'),
      value: invitation => invitation.email,
    },
    {
      key: 'role',
      header: labels.columns.role,
      width: 180,
      font: 'interface',
      tone: quiet,
      value: invitation => invitation.role,
    },
    {
      key: 'emailStatus',
      header: labels.columns.emailStatus,
      kind: 'status',
      width: 240,
      status: invitation => invitation.emailStatus,
    },
    {
      key: 'expires',
      header: labels.columns.expires,
      width: 140,
      font: 'interface',
      // Figma draws no expired invitation: the tertiary tone is a stand-in.
      tone: quiet,
      value: invitation => invitation.expires,
    },
    {
      key: 'actions',
      header: labels.columns.actions,
      kind: 'action',
      width: 28,
      menu: {
        label: invitation => labels.actionsFor(invitation.email),
        items: invitation => invitation.actions ?? [],
      },
    },
  ];

  return (
    <DataBlock
      {...block}
      variant={variant}
      state={state === 'error' ? 'error' : 'populated'}
      label={count && (state === 'populated' || state === 'empty') ? count : labels.title}
      labels={labels}
      message={
        state === 'empty' ? (
          <EmptyState
            size="block"
            title={labels.empty.title}
            action={
              onInvite && labels.empty.action
                ? { label: labels.empty.action, onClick: onInvite }
                : undefined
            }
          >
            {labels.empty.body}
          </EmptyState>
        ) : undefined
      }
    >
      <Table
        label={labels.title}
        density="comfortable"
        columns={columns}
        rows={invitations}
        rowKey={invitation => invitation.id}
        loading={state === 'loading' ? 3 : undefined}
      />
    </DataBlock>
  );
}
