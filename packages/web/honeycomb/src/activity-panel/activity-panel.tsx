import { useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { space } from '@graphql-hive/design-tokens';
import { Button } from '../button/button';
import type { IconName } from '../icon/icon';
import { Link, type LinkProps } from '../link/link';
import {
  Menu,
  MenuItem,
  MenuSectionHead,
  rowAttributes,
  RowContent,
  type RowProps,
} from '../menu/menu';
import {
  MenuEmptyState,
  MenuFooter,
  MenuHint,
  MenuPanelHead,
  MenuSkeletonRow,
} from '../menu/menu-panel';
import { Segment, SegmentedControl } from '../segmented-control/segmented-control';
import * as floating from '../floating/floating.css';
import * as menuStyles from '../menu/menu.css';
import * as styles from './activity-panel.css';

export type ActivityFilter = 'all' | 'needs attention' | 'schema' | 'org';

export type ActivityEntry = {
  id: string;
  icon: IconName;
  title: string;
  /** Where it happened and who did it. */
  subtitle?: string;
  /** When: a time today, or "since 13:40" for something still going on. */
  time: string;
  /** A dot before the time, for an entry that went wrong. */
  status?: RowProps['status'];
  /** Marks an entry the person hasn't seen yet. */
  unseen?: boolean;
};

export type ActivityGroup = { label: string; entries: readonly ActivityEntry[] };

export type ActivityPanelProps = {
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

const names: Record<ActivityFilter, string> = {
  all: 'All',
  'needs attention': 'Needs attention',
  schema: 'Schema',
  org: 'Org',
};

const skeleton = ['long', 'medium', 'short', 'long', 'medium'] as const;

/** The log the bell opens: what is going on right now, then what happened, newest first. */
export function ActivityPanel({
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

  const row = (entry: ActivityEntry, first: boolean) => (
    <div
      key={entry.id}
      role="menuitem"
      tabIndex={highlight === entry.id || (highlight === undefined && first) ? 0 : -1}
      data-entry=""
      {...rowAttributes({ unseen: entry.unseen })}
      {...(highlight === entry.id ? { 'data-highlighted': '' } : {})}
      onFocus={() => setHighlight(entry.id)}
      onPointerMove={event => {
        if (highlight !== entry.id) {
          event.currentTarget.focus({ preventScroll: true });
        }
      }}
      onClick={() => {
        onOpenEntry(entry);
        setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpenEntry(entry);
          setOpen(false);
        }
      }}
    >
      <RowContent
        icon={entry.icon}
        subtitle={entry.subtitle}
        status={entry.status}
        type={entry.time}
      >
        {entry.title}
      </RowContent>
    </div>
  );

  const firstId = now[0]?.id ?? shown[0]?.entries[0]?.id;

  return (
    <BasePopover.Root open={open ?? inner} onOpenChange={next => setOpen(next)}>
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner
          side="bottom"
          align="end"
          sideOffset={sideOffset}
          alignOffset={alignOffset}
          className={floating.positioner}
        >
          <BasePopover.Popup
            ref={popup}
            initialFocus={popup}
            aria-label="Activity"
            onKeyDown={onKeyDown}
            className={`${floating.floating({ kind: 'panel' })} ${styles.panel}`}
            onKeyDownCapture={() => setKeyboard(true)}
            onPointerMove={() => setKeyboard(false)}
            {...(keyboard ? { 'data-keyboard': '' } : {})}
          >
            <MenuPanelHead
              tag={organization}
              action={
                <Menu
                  align="end"
                  trigger={
                    <Button
                      iconOnly
                      variant="ghost"
                      size="sm"
                      icon="dots-three"
                      label="More actions"
                    />
                  }
                >
                  <MenuItem icon="check" onClick={onMarkAllSeen}>
                    Mark all as seen
                  </MenuItem>
                  <MenuItem icon="gear" onClick={onSettings}>
                    Activity settings
                  </MenuItem>
                </Menu>
              }
            >
              Activity
            </MenuPanelHead>
            <div className={styles.filter}>
              <SegmentedControl
                size="sm"
                aria-label="Show"
                value={filter}
                onValueChange={next => onFilterChange(next as ActivityFilter)}
              >
                <Segment value="all">{names.all}</Segment>
                <Segment value="needs attention" count={attention || undefined}>
                  {names['needs attention']}
                </Segment>
                <Segment value="schema">{names.schema}</Segment>
                <Segment value="org">{names.org}</Segment>
              </SegmentedControl>
            </div>
            <div className={styles.rule} />
            <div ref={body} className={styles.body} aria-busy={loading}>
              {loading ? (
                <div className={styles.loading}>
                  {skeleton.map((length, index) => (
                    <MenuSkeletonRow key={index} lines="two" length={length} />
                  ))}
                </div>
              ) : (
                <>
                  {now.length > 0 ? (
                    <div className={menuStyles.group.highlight} role="group" aria-label="Right now">
                      <MenuSectionHead rule>Right now</MenuSectionHead>
                      {now.map(entry => row(entry, entry.id === firstId))}
                    </div>
                  ) : null}
                  {shown.map(group => (
                    <div
                      key={group.label}
                      className={styles.group}
                      role="group"
                      aria-label={group.label}
                    >
                      <MenuSectionHead rule>{group.label}</MenuSectionHead>
                      {group.entries.map(entry => row(entry, entry.id === firstId))}
                    </div>
                  ))}
                  {off ? (
                    <>
                      <MenuEmptyState icon="bell" title={`${names[filter]} is off`}>
                        You turned it off in your Activity settings. Only what needs attention shows
                        here.
                      </MenuEmptyState>
                      {onTurnOn ? (
                        <div className={menuStyles.linkRow}>
                          <Link
                            kind="internal"
                            href="#"
                            onClick={event => {
                              event.preventDefault();
                              onTurnOn();
                            }}
                          >
                            Turn {names[filter]} on
                          </Link>
                        </div>
                      ) : null}
                    </>
                  ) : empty && filter === 'needs attention' ? (
                    <MenuEmptyState icon="check-circle" title="Nothing needs attention">
                      Firing alerts, failed checks and usage limits show up here until they’re
                      resolved.
                    </MenuEmptyState>
                  ) : empty ? (
                    <MenuEmptyState icon="bell" title="Nothing yet">
                      Schema publishes, checks and alerts in {organization} show up here.
                    </MenuEmptyState>
                  ) : null}
                </>
              )}
            </div>
            <MenuFooter
              end={
                whatsNew ? (
                  <Link kind="internal" {...whatsNew}>
                    What’s new
                  </Link>
                ) : undefined
              }
            >
              <MenuHint keys={['↑', '↓']}>move</MenuHint>
              <MenuHint keys={['↵']}>open</MenuHint>
              <MenuHint keys={['esc']}>close</MenuHint>
            </MenuFooter>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
