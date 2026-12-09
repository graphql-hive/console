import type { ReactElement, ReactNode } from 'react';
import {
  Banner,
  Icon,
  SearchField,
  Status,
  Tag,
  Tooltip,
  type IconName,
  type LinkAction,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { FilterRow, type FilterRowProps } from '../../filters/filter-row/filter-row';
import { MenuEmptyState } from '../../floating/menu/menu-panel';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { Avatar } from '../../patterns/avatar/avatar';
import { DataBlock, type DataBlockLabels, type DataBlockOptions } from '../block/data-block';
import { membershipStyles as styles } from './membership.css';

export type MemberEntry = {
  id: string;
  name: string;
  email: string;
  /** How they sign in, as an icon after the name. `label` names it for assistive technology. */
  signIn?: { icon: IconName; label: string };
  /** Managed by the identity provider: a tag after the name, with what that means in a tip. */
  scim?: { label: string; tip?: ReactNode };
  /** SCIM matched this account and nobody confirmed it yet: "SCIM match to review". */
  review?: string;
  /** Turned off in the identity provider. The row is quiet and the role cell says so. */
  off?: { label: string };
  /** The role's name, or "Set by groups". */
  role: string;
  /** Where the role applies, in words: "All resources", "2 projects", "platform-team, api-team". */
  access: string;
  /** What can be done to this member, behind the row's "more" button. None means no button. */
  actions?: MenuItems;
};

export type MembersBlockLabels = DataBlockLabels & {
  /** The block's name while there is no count to show: "Members". */
  title: string;
  searchPlaceholder: string;
  /** Names the search field for assistive technology. */
  search: string;
  clearSearch: string;
  columns: { member: string; email: string; role: string; access: string; actions: string };
  /** Names a row's "more" button: `name => "Actions for Mira Patel"`. */
  actionsFor: (name: string) => string;
  /** When the search finds nobody: "No members match “zoe”. Try a name or an email address." */
  noMatch: (search: string) => ReactNode;
  /** What `error` says, with the error's id. */
  errorTitle: string;
  errorBody: ReactNode;
};

export type MembersBlockProps = DataBlockOptions & {
  state?: 'populated' | 'loading' | 'error';
  members: readonly MemberEntry[];
  /** The block's head: "6 members", "2 of 8 members". */
  count?: string;
  search: string;
  onSearchChange: (search: string) => void;
  /** The Filter button and its chips, beside the search. */
  filters?: FilterRowProps;
  /** A notice over the table, such as SCIM matches waiting for review, with its one link. */
  notice?: { message: ReactNode; link?: LinkAction };
  labels: MembersBlockLabels;
};

function MemberName({ member }: { member: MemberEntry }): ReactElement {
  return (
    <span className={member.scim ? styles.nameCell : `${styles.nameCell} ${styles.memberCell}`}>
      <Avatar name={member.name} size="sm" />
      <span className={member.off ? styles.name.off : styles.name.default}>{member.name}</span>
      {member.signIn ? (
        <span className={styles.mark} role="img" aria-label={member.signIn.label}>
          <Icon name={member.signIn.icon} />
        </span>
      ) : null}
      {member.scim ? (
        <Tooltip content={member.scim.tip} disabled={!member.scim.tip}>
          <span className={styles.mark}>
            <Tag icon="shield-check">{member.scim.label}</Tag>
          </span>
        </Tooltip>
      ) : null}
      {member.review ? <Status tone="warning">{member.review}</Status> : null}
    </span>
  );
}

/**
 * Everyone in the organization: the role each has and where it applies. The search and the Filter
 * button sit over the table, and a row's "more" button holds what the viewer may do to it.
 */
export function MembersBlock({
  state = 'populated',
  members,
  count,
  search,
  onSearchChange,
  filters,
  notice,
  labels,
  variant = 'panel',
  onRetry,
  ...block
}: MembersBlockProps): ReactElement {
  const quiet = (member: MemberEntry) => (member.off ? 'tertiary' : 'secondary');
  const columns: TableColumn<MemberEntry>[] = [
    {
      key: 'member',
      header: labels.columns.member,
      kind: 'custom',
      width: 320,
      render: member => <MemberName member={member} />,
    },
    {
      key: 'email',
      header: labels.columns.email,
      width: 280,
      font: 'interface',
      tone: quiet,
      value: member => member.email,
    },
    {
      key: 'role',
      header: labels.columns.role,
      kind: 'custom',
      width: 160,
      render: member =>
        member.off ? (
          <Status tone="danger">{member.off.label}</Status>
        ) : (
          <span className={styles.name.default}>{member.role}</span>
        ),
    },
    {
      key: 'access',
      header: labels.columns.access,
      font: 'interface',
      tone: quiet,
      value: member => member.access,
    },
    {
      key: 'actions',
      header: labels.columns.actions,
      kind: 'action',
      width: 28,
      menu: {
        label: member => labels.actionsFor(member.name),
        items: member => member.actions ?? [],
      },
    },
  ];

  return (
    <div className={styles.root}>
      {state === 'error' ? null : (
        <ControlsRow
          leading={
            <>
              <div className={styles.search}>
                <SearchField
                  variant="raised"
                  placeholder={labels.searchPlaceholder}
                  label={labels.search}
                  clearLabel={labels.clearSearch}
                  value={search}
                  onValueChange={onSearchChange}
                />
              </div>
              {filters ? <FilterRow {...filters} /> : null}
            </>
          }
        />
      )}
      <DataBlock
        {...block}
        variant={variant}
        state="populated"
        label={state === 'populated' && count ? count : labels.title}
        labels={labels}
        message={
          state === 'error' ? (
            <MenuEmptyState
              icon="warning"
              title={labels.errorTitle}
              action={onRetry ? { label: labels.retry, onClick: onRetry } : undefined}
            >
              {labels.errorBody}
            </MenuEmptyState>
          ) : undefined
        }
      >
        <div className={styles.content}>
          {notice && state === 'populated' ? (
            <Banner tone="warning" link={notice.link}>
              {notice.message}
            </Banner>
          ) : null}
          <Table
            label={labels.title}
            density="comfortable"
            columns={columns}
            rows={members}
            rowKey={member => member.id}
            loading={state === 'loading' ? 6 : undefined}
            empty={{ message: labels.noMatch(search) }}
          />
        </div>
      </DataBlock>
    </div>
  );
}
