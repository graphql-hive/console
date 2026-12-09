import type { ReactElement, ReactNode } from 'react';
import { Card } from '@graphql-hive/honeycomb-primitives';
import { MenuSkeletonRow } from '../../floating/menu/menu-panel';
import { Form } from '../../forms/form/form';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { Avatar } from '../../patterns/avatar/avatar';
import { organizationEntryStyles as styles } from './organization-entry.css';

type RequestAction = { label: string; onClick: () => void };

export type OrganizationRequestProps =
  | {
      /** The request is being looked up. */
      state: 'loading';
    }
  | {
      /** The request is open and this account can answer it. */
      state: 'ask';
      title: ReactNode;
      description: ReactNode;
      /** The answer couldn't be recorded: "Couldn't join the-guild. Try again in a moment." */
      error?: ReactNode;
      organization: {
        name: string;
        /** Overrides the initials taken from `name`. */
        initials?: string;
        /** The role offered, or the owner now, and who the request was sent to. */
        detail: ReactNode;
      };
      /** The answer is on its way: the accept button reads `busyLabel` and can't be pressed. */
      busy?: boolean;
      /** Says no, or not now. */
      decline: RequestAction;
      accept: RequestAction & { busyLabel: string };
      /** How long the request works, under the card. */
      note?: ReactNode;
    }
  | {
      /** The request can't be answered here: expired, another account, already a member. */
      state: 'message';
      title: string;
      text: ReactNode;
      action: RequestAction;
      secondaryAction?: RequestAction;
    };

function RequestSkeleton({ kind }: { kind: 'invitation' | 'transfer' }): ReactElement {
  return (
    <div className={styles.skeleton} aria-hidden>
      <div className={styles.skeletonTitle}>
        <span className={styles.titleBar[kind]} />
      </div>
      <div
        className={`${styles.skeletonBody} ${styles.skeletonBodyHeight[kind === 'transfer' ? 3 : 2]}`}
      >
        <span className={styles.bodyBar.full} />
        {kind === 'transfer' ? <span className={styles.bodyBar.long} /> : null}
        <span className={styles.bodyBar.short} />
      </div>
      <div className={styles.skeletonOrganization}>
        <MenuSkeletonRow lines="two" />
      </div>
      <div className={styles.skeletonActions}>
        <span className={styles.declineBar[kind]} />
        <span className={styles.acceptBar[kind]} />
      </div>
    </div>
  );
}

/** The block JoinOrganization and OwnershipTransfer share. Not exported from the package. */
export function OrganizationRequest({
  kind,
  ...props
}: OrganizationRequestProps & { kind: 'invitation' | 'transfer' }): ReactElement {
  if (props.state === 'message') {
    return (
      <EmptyState
        size="block"
        illustration={false}
        title={props.title}
        action={props.action}
        secondaryAction={props.secondaryAction}
      >
        {props.text}
      </EmptyState>
    );
  }
  if (props.state === 'loading') {
    return (
      <div className={styles.block}>
        <div className={styles.card}>
          <Card>
            <div className={styles.body}>
              <RequestSkeleton kind={kind} />
            </div>
          </Card>
        </div>
      </div>
    );
  }
  const { title, description, error, organization, busy = false, decline, accept, note } = props;
  return (
    <div className={styles.block}>
      <div className={styles.card}>
        <Card>
          <div className={styles.body}>
            <Form
              title={title}
              description={description}
              error={error}
              actions={[
                { label: decline.label, variant: 'secondary', onClick: decline.onClick },
                { submit: true, label: busy ? accept.busyLabel : accept.label, disabled: busy },
              ]}
              onSubmit={accept.onClick}
            >
              <div className={styles.organization}>
                <Avatar shape="square" name={organization.name} initials={organization.initials} />
                <div className={styles.organizationText}>
                  <span className={styles.organizationName}>{organization.name}</span>
                  <span className={styles.organizationDetail}>{organization.detail}</span>
                </div>
              </div>
            </Form>
          </div>
        </Card>
      </div>
      {note ? <p className={styles.note}>{note}</p> : null}
    </div>
  );
}
