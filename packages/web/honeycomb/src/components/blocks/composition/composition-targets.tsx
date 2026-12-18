import type { ReactElement, ReactNode } from 'react';
import {
  Button,
  Link,
  SearchField,
  SegmentedControl,
  Tooltip,
  type ButtonAction,
  type LinkProps,
  type MenuItems,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import {
  CompositionErrors,
  type CompositionError,
} from '../../data/composition-errors/composition-errors';
import { Table, type TableColumn } from '../../data/table/table';
import { DropdownButton } from '../../navigation/dropdown-button/dropdown-button';
import { DataBlock, type DataBlockLabels } from '../block/data-block';
import type { PageTableQuickFilter } from '../page-table-block/page-table-block';
import { compositionStyles as styles } from './composition.css';

export type CompositionTarget = {
  id: string;
  name: string;
  /** What the target composes on now: "Composition 2", "Legacy v1". */
  composesOn: string;
  /** When it last composed, or how it does on the next version: "Today 14:02", "Fails, 1 error". */
  status: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** Why it fails on the next version. A target with errors opens them under its row. */
  errors?: readonly CompositionError[];
  /** Under the errors: "Full report". */
  reportLink?: LinkProps;
  setting: {
    /** What is picked: "Project default", "Composition 2", or "Moving…" while it saves. */
    label: string;
    /** The versions to pick from. */
    items: MenuItems;
    /** The change is on its way. */
    busy?: boolean;
    /** Why this person can't change this target. The button stays, disabled, with this in a tip. */
    disabledReason?: string;
  };
  /** Composes the target on the next version when that hasn't been tried: "Try". */
  tryAction?: ButtonAction;
};

export type CompositionTargetsLabels = {
  /** The block's name: "Targets". */
  title: string;
  /** `status` is "Last composed", or "On Composition 2" while a next version is coming. */
  columns: { target: string; composesOn: string; status: string; setting: string };
  /** Names a target's errors for assistive technology: "Composition errors". */
  errors: string;
  searchPlaceholder: string;
  /** Names the search field for assistive technology. */
  search: string;
  clearSearch: string;
  /** When the search or the filter leaves nothing. */
  noMatch: string;
  loadMore: string;
  block: DataBlockLabels;
};

export type CompositionTargetsProps = {
  state?: 'populated' | 'loading' | 'error';
  /** Already searched, filtered and ordered: the ones that fail come first. */
  targets: readonly CompositionTarget[];
  /** A link at the end of the head: "Upgrade report". */
  link?: LinkProps;
  /** The target whose errors are open. */
  openId?: string;
  onOpenChange?: (id: string | undefined) => void;
  /** Search and the All or Fails switch show for a project with many targets. */
  search?: { value: string; onValueChange: (value: string) => void };
  quickFilter?: PageTableQuickFilter;
  /** Under the targets: "Showing 8 of 24". */
  count?: ReactNode;
  /** Shows Load more beside `count`. */
  onLoadMore?: () => void;
  onRetry: () => void;
  labels: CompositionTargetsLabels;
};

function TargetSetting({ target }: { target: CompositionTarget }): ReactElement {
  const { setting, tryAction } = target;
  const off = setting.busy || !!setting.disabledReason;
  const button = (
    <DropdownButton
      variant="inset"
      size="sm"
      align="end"
      items={off ? undefined : setting.items}
      disabled={off}
      focusableWhenDisabled={!!setting.disabledReason}
    >
      {setting.label}
    </DropdownButton>
  );
  return (
    <span className={styles.setting}>
      {tryAction ? (
        <Button size="sm" disabled={tryAction.disabled} onClick={tryAction.onClick}>
          {tryAction.label}
        </Button>
      ) : null}
      {setting.disabledReason ? (
        <Tooltip content={setting.disabledReason} describes>
          {button}
        </Tooltip>
      ) : (
        button
      )}
    </span>
  );
}

function TargetErrors({
  target,
  label,
}: {
  target: CompositionTarget;
  label: string;
}): ReactElement {
  return (
    <div className={styles.errors}>
      <div className={styles.errorsList}>
        <CompositionErrors label={label} errors={target.errors ?? []} />
      </div>
      {target.reportLink ? <Link {...target.reportLink} /> : null}
    </div>
  );
}

/**
 * Figma's CompositionTargets: what each target of a project composes on, how it does on the next
 * version, and the version it is set to. A target that fails opens its errors under its row.
 */
export function CompositionTargets({
  state = 'populated',
  targets,
  link,
  openId,
  onOpenChange,
  search,
  quickFilter,
  count,
  onLoadMore,
  onRetry,
  labels,
}: CompositionTargetsProps): ReactElement {
  const columns: TableColumn<CompositionTarget>[] = [
    {
      key: 'target',
      header: labels.columns.target,
      font: 'interface',
      value: target => target.name,
    },
    {
      key: 'composesOn',
      header: labels.columns.composesOn,
      width: 150,
      font: 'interface',
      tone: 'secondary',
      value: target => target.composesOn,
    },
    {
      key: 'status',
      header: labels.columns.status,
      width: 166,
      kind: 'status',
      status: target => target.status,
    },
    {
      key: 'setting',
      header: labels.columns.setting,
      width: 190,
      align: 'end',
      kind: 'custom',
      interactive: true,
      render: target => <TargetSetting target={target} />,
    },
  ];

  return (
    <DataBlock
      variant="panel"
      label={labels.title}
      link={state === 'populated' ? link : undefined}
      state={state}
      onRetry={onRetry}
      labels={labels.block}
    >
      <div className={styles.targets}>
        {search || quickFilter ? (
          <div className={styles.filters}>
            {search ? (
              <div className={styles.search}>
                <SearchField
                  variant="inset"
                  placeholder={labels.searchPlaceholder}
                  label={labels.search}
                  clearLabel={labels.clearSearch}
                  value={search.value}
                  onValueChange={search.onValueChange}
                />
              </div>
            ) : null}
            {quickFilter ? (
              <SegmentedControl
                aria-label={quickFilter.label}
                value={quickFilter.value}
                onValueChange={quickFilter.onValueChange}
                options={quickFilter.options}
              />
            ) : null}
          </div>
        ) : null}
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns}
          rows={targets}
          rowKey={target => target.id}
          rowToggles={target => !!target.errors?.length}
          onRowToggle={
            onOpenChange
              ? target => onOpenChange(target.id === openId ? undefined : target.id)
              : undefined
          }
          rowDetail={target =>
            target.id === openId && target.errors?.length ? (
              <TargetErrors target={target} label={labels.errors} />
            ) : undefined
          }
          empty={{ message: labels.noMatch }}
          footer={
            count || onLoadMore
              ? {
                  text: count,
                  action: onLoadMore ? { label: labels.loadMore, onClick: onLoadMore } : undefined,
                }
              : undefined
          }
        />
      </div>
    </DataBlock>
  );
}
