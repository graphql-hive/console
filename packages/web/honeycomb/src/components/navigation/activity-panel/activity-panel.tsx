import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { space } from '@graphql-hive/design-tokens';
import {
  ActionLink,
  isPlainClick,
  MenuDivider,
  MenuEmptyState,
  MenuFooter,
  MenuPanelHead,
  MenuSectionHead,
  MenuSkeletonRow,
  rowAttributes,
  RowContent,
  rowElement,
  SegmentedControl,
  Stack,
  type IconName,
  type LinkProps,
  type MenuRowProps,
  type RowLink,
} from '@graphql-hive/honeycomb-primitives';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { activityPanelStyles } from './activity-panel.css';

export type ActivityFilter = 'all' | 'needs attention' | 'schema' | 'org';

export type ActivityEntry = RowLink & {
  id: string;
  icon: IconName;
  title: string;
  /** Where it happened and who did it. */
  subtitle?: string;
  /** When: a time today, or "since 13:40" for something still going on. */
  time: string;
  /** A dot before the time, for an entry that went wrong. */
  status?: MenuRowProps['status'];
  /** Marks an entry the person hasn't seen yet. */
  unseen?: boolean;
};

export type ActivityGroup = { label: string; entries: readonly ActivityEntry[] };

/** What one entry says, the same in the Activity panel and on the Activity page. */
export function ActivityEntryContent({ entry }: { entry: ActivityEntry }): ReactElement {
  return (
    <RowContent icon={entry.icon} subtitle={entry.subtitle} status={entry.status} type={entry.time}>
      {entry.title}
    </RowContent>
  );
}

export type ActivityPanelLabels = {
  /** The panel's title, such as "Activity". */
  title: string;
  /** Names the `···` button for assistive technology. */
  moreActions: string;
  markAllSeen: string;
  settings: string;
  /** Names the filter for assistive technology. */
  filter: string;
  filters: Record<ActivityFilter, string>;
  /** The head of what is still true, such as "Right now". */
  rightNow: string;
  /** The filter's kind is turned off. `filter` is its name from `filters`. */
  off: { title: (filter: string) => string; body: string; turnOn: (filter: string) => string };
  nothingNeedsAttention: { title: string; body: string };
  nothingYet: { title: string; body: (organization: string) => string };
  /** The key hints in the footer. */
  hints: { move: string; open: string; close: string };
  whatsNew: string;
};

export type ActivityPanelProps = {
  labels: ActivityPanelLabels;
  /** The element that opens the panel, the bell. It must take a ref and spread its props. */
  trigger: ReactElement<Record<string, unknown>>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The gap between the trigger and the panel, in px. In the Header pass `headerOffset.sm`. */
  sideOffset?: number;
  /** Moves the panel along the trigger's edge, in px, to line it up with the header's end. */
  alignOffset?: number;
  /** The organization the log is for, shown as a tag beside the title. */
  organization: string;
  filter: ActivityFilter;
  onFilterChange: (filter: ActivityFilter) => void;
  /** How many things need attention, shown on that filter. */
  attention?: number;
  /** What is still true right now: an alert firing, a limit passed. At most three. */
  now?: readonly ActivityEntry[];
  /** The log, newest first, grouped by day. */
  groups: readonly ActivityGroup[];
  /** Shows placeholder rows while the log loads. */
  loading?: boolean;
  /** The filter's kind is turned off in the person's Activity settings. What needs attention still shows. */
  off?: boolean;
  /** Turns the filter's kind back on, from the off state. */
  onTurnOn?: () => void;
  /** An entry was chosen. The panel closes. */
  onOpenEntry: (entry: ActivityEntry) => void;
  onMarkAllSeen: () => void;
  onSettings: () => void;
  /** The What's new link in the footer, to the product changelog. */
  whatsNew?: Pick<LinkProps, 'href' | 'render' | 'onClick'>;
};

type ActivityRowProps = {
  entry: ActivityEntry;
  /** Whether Tab lands on this row. */
  tabStop: boolean;
  highlighted: boolean;
  onHighlight: (id: string) => void;
  onOpen: (entry: ActivityEntry) => void;
};

function ActivityRow({
  entry,
  tabStop,
  highlighted,
  onHighlight,
  onOpen,
}: ActivityRowProps): ReactElement {
  return rowElement(
    entry,
    undefined,
    {
      role: 'menuitem',
      tabIndex: tabStop ? 0 : -1,
      'data-entry': '',
      ...rowAttributes({ unseen: entry.unseen }),
      ...(highlighted ? { 'data-highlighted': '' } : {}),
      onFocus: () => onHighlight(entry.id),
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (!highlighted) {
          event.currentTarget.focus({ preventScroll: true });
        }
      },
      onClick: (event: MouseEvent<HTMLElement>) => {
        if (isPlainClick(event)) {
          onOpen(entry);
        }
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          // Through the row's own click, so a link row also goes where its link goes.
          event.currentTarget.click();
        }
      },
    },
    <ActivityEntryContent entry={entry} />,
  );
}

function ActivityGroupItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}): ReactElement {
  return (
    <Stack gap={0.5} render={<div role="group" aria-label={label} />}>
      <MenuSectionHead rule>{label}</MenuSectionHead>
      {children}
    </Stack>
  );
}

const skeleton = ['long', 'medium', 'short', 'long', 'medium'] as const;

/** The log the bell opens: what is going on right now, then what happened, newest first. */
export function ActivityPanel({
  labels,
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  sideOffset = space[1.5],
  alignOffset = 0,
  organization,
  filter,
  onFilterChange,
  attention,
  now = [],
  groups,
  loading = false,
  off = false,
  onTurnOn,
  onOpenEntry,
  onMarkAllSeen,
  onSettings,
  whatsNew,
}: ActivityPanelProps): ReactElement {
  const names = labels.filters;
  const [inner, setInner] = useState(defaultOpen ?? false);
  const [keyboard, setKeyboard] = useState(false);
  const [highlight, setHighlight] = useState<string>();
  const body = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const setOpen = (next: boolean) => {
    setInner(next);
    onOpenChange?.(next);
  };

  const shown = groups.filter(group => group.entries.length > 0);
  const empty = now.length === 0 && shown.length === 0;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rows = [...(body.current?.querySelectorAll<HTMLElement>('[data-entry]') ?? [])];
    const at = rows.indexOf(event.target as HTMLElement);
    if (at === -1 && event.target !== popup.current) {
      return;
    }
    const to =
      event.key === 'ArrowDown'
        ? Math.min(at + 1, rows.length - 1)
        : event.key === 'ArrowUp'
          ? Math.max(at - 1, 0)
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? rows.length - 1
              : undefined;
    if (to === undefined || rows.length === 0) {
      return;
    }
    event.preventDefault();
    rows[to]?.focus();
  };

  const firstId = now[0]?.id ?? shown[0]?.entries[0]?.id;

  const openEntry = (entry: ActivityEntry) => {
    onOpenEntry(entry);
    setOpen(false);
  };

  const row = (entry: ActivityEntry) => (
    <ActivityRow
      key={entry.id}
      entry={entry}
      tabStop={highlight === entry.id || (highlight === undefined && entry.id === firstId)}
      highlighted={highlight === entry.id}
      onHighlight={setHighlight}
      onOpen={openEntry}
    />
  );

  return (
    <BasePopover.Root open={open ?? inner} onOpenChange={next => setOpen(next)}>
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner
          side="bottom"
          align="end"
          sideOffset={sideOffset}
          alignOffset={alignOffset}
          className={floatingStyles.positioner}
        >
          <BasePopover.Popup
            ref={popup}
            initialFocus={popup}
            aria-label={labels.title}
            onKeyDown={onKeyDown}
            className={`${floatingStyles.floating({ kind: 'panel' })} ${activityPanelStyles.panel}`}
            onKeyDownCapture={() => setKeyboard(true)}
            onPointerMove={() => setKeyboard(false)}
            {...(keyboard ? { 'data-keyboard': '' } : {})}
          >
            <MenuPanelHead
              tag={organization}
              action={{
                icon: 'dots-three',
                label: labels.moreActions,
                items: [
                  { label: labels.markAllSeen, icon: 'check', onSelect: onMarkAllSeen },
                  { label: labels.settings, icon: 'gear', onSelect: onSettings },
                ],
              }}
            >
              {labels.title}
            </MenuPanelHead>
            <div className={activityPanelStyles.filter}>
              <SegmentedControl
                size="sm"
                aria-label={labels.filter}
                value={filter}
                onValueChange={next => onFilterChange(next as ActivityFilter)}
                options={[
                  { value: 'all', label: names.all },
                  {
                    value: 'needs attention',
                    label: names['needs attention'],
                    count: attention || undefined,
                  },
                  { value: 'schema', label: names.schema },
                  { value: 'org', label: names.org },
                ]}
              />
            </div>
            <MenuDivider />
            <Scroller grow maxHeight={522} focusable={false}>
              <div ref={body} className={activityPanelStyles.body} aria-busy={loading}>
                {loading ? (
                  <Stack gap={0.5}>
                    {skeleton.map((length, index) => (
                      <MenuSkeletonRow key={index} lines="two" length={length} />
                    ))}
                  </Stack>
                ) : (
                  <>
                    {now.length > 0 ? (
                      <div
                        className={menuStyles.group.highlight}
                        role="group"
                        aria-label={labels.rightNow}
                      >
                        <MenuSectionHead rule>{labels.rightNow}</MenuSectionHead>
                        {now.map(row)}
                      </div>
                    ) : null}
                    {shown.map(group => (
                      <ActivityGroupItem key={group.label} label={group.label}>
                        {group.entries.map(row)}
                      </ActivityGroupItem>
                    ))}
                    {off ? (
                      <>
                        <MenuEmptyState icon="bell" title={labels.off.title(names[filter])}>
                          {labels.off.body}
                        </MenuEmptyState>
                        {onTurnOn ? (
                          <div className={menuStyles.linkRow}>
                            <ActionLink
                              kind="internal"
                              action={{
                                label: labels.off.turnOn(names[filter]),
                                onClick: onTurnOn,
                              }}
                            />
                          </div>
                        ) : null}
                      </>
                    ) : empty && filter === 'needs attention' ? (
                      <MenuEmptyState
                        icon="check-circle"
                        title={labels.nothingNeedsAttention.title}
                      >
                        {labels.nothingNeedsAttention.body}
                      </MenuEmptyState>
                    ) : empty ? (
                      <MenuEmptyState icon="bell" title={labels.nothingYet.title}>
                        {labels.nothingYet.body(organization)}
                      </MenuEmptyState>
                    ) : null}
                  </>
                )}
              </div>
            </Scroller>
            <MenuFooter
              hints={[
                { keys: ['↑', '↓'], label: labels.hints.move },
                { keys: ['↵'], label: labels.hints.open },
                { keys: ['esc'], label: labels.hints.close },
              ]}
              link={whatsNew ? { ...whatsNew, label: labels.whatsNew } : undefined}
            />
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
