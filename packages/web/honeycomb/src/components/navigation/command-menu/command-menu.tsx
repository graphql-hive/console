import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
} from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import {
  ItemEnd,
  MenuSectionHead,
  rowAttributes,
  RowContent,
  type MenuItemAction,
} from '../../floating/menu/menu';
import { MenuEmptyState, MenuFooter, MenuSkeletonRow } from '../../floating/menu/menu-panel';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Scroller } from '../../layouts/scroll-area/scroll-area';
import { Kbd } from '../../primitives/kbd/kbd';
import { isPlainClick, rowElement, type RowLink } from '../../primitives/link/row-link';
import { MenuTabs } from '../menu-tabs/menu-tabs';
import { floatingStyles } from '../../floating/floating/floating.css';
import { commandMenuStyles } from './command-menu.css';

export type CommandMenuItem = RowLink & {
  id: string;
  icon: IconName;
  title: string;
  /** Where it lives, such as the project and target. */
  subtitle?: string;
  /** What kind of thing it is: Target, Contract, Page. */
  type: string;
  /** Whether the person has pinned it. Decides which pin action the row offers. */
  pinned?: boolean;
};

export type CommandMenuGroup = { label: string; items: readonly CommandMenuItem[] };

export type CommandMenuTab = {
  value: string;
  label: string;
  /** Shown as a chip, for a number worth noticing such as your pins. */
  count?: number;
};

export type CommandMenuLabels = {
  /** Names the menu and its field for assistive technology, such as "Search". */
  search: string;
  placeholder: string;
  /** Names the tabs for assistive technology. */
  tabs: string;
  /** Names the list of results for assistive technology. */
  results: string;
  copyLink: string;
  /** In the row's type for a moment after copying. */
  linkCopied: string;
  pin: string;
  unpin: string;
  /** A query with no results. */
  nothingMatches: { title: (query: string) => string; body: string };
  /** No query and nothing to list. */
  noPins: { title: string; body: string };
  /** The key hints in the footer. */
  hints: { navigate: string; open: string; actions: string; close: string };
};

export type CommandMenuProps = {
  labels: CommandMenuLabels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  /** Filters under the search row. Leave them out for one unfiltered list. */
  tabs?: readonly CommandMenuTab[];
  tab?: string;
  onTabChange?: (tab: string) => void;
  /** The results for the query and tab, already filtered and grouped by the host. */
  groups: readonly CommandMenuGroup[];
  /** Shows placeholder rows while the host is searching. */
  loading?: boolean;
  /** A result was chosen. The menu closes. */
  onSelect: (item: CommandMenuItem) => void;
  /** Adds the copy link action to rows. */
  onCopyLink?: (item: CommandMenuItem) => void;
  /** Adds the pin or unpin action to rows. */
  onPinChange?: (item: CommandMenuItem, pinned: boolean) => void;
};

const skeleton = ['medium', 'long', 'short', 'long', 'medium'] as const;

/**
 * The ⌘K menu: a search row, filter tabs and grouped results, over a scrim. It holds no data and
 * does no searching; the host passes the results for the query it is given.
 */
export function CommandMenu({
  labels,
  open,
  onOpenChange,
  query,
  onQueryChange,
  tabs,
  tab,
  onTabChange,
  groups,
  loading = false,
  onSelect,
  onCopyLink,
  onPinChange,
}: CommandMenuProps): ReactElement {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(0);
  // The action of the active row the arrow keys are on, or -1 for the row itself.
  const [action, setAction] = useState(-1);
  const [copied, setCopied] = useState<string>();

  const items = groups.flatMap(group => group.items);
  const at = Math.min(active, items.length - 1);
  const current = items[at];
  const showing = loading
    ? 'loading'
    : items.length > 0
      ? 'results'
      : query.trim()
        ? 'none'
        : 'idle';

  useEffect(() => {
    if (!open) {
      setActive(0);
      setAction(-1);
      setCopied(undefined);
    }
  }, [open]);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(undefined), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const optionId = (item: CommandMenuItem) => `${id}-${item.id}`;

  useEffect(() => {
    if (current) {
      document.getElementById(`${id}-${current.id}`)?.scrollIntoView({ block: 'nearest' });
    }
  }, [id, current]);

  const actionsOf = (item: CommandMenuItem): MenuItemAction[] => {
    const actions: MenuItemAction[] = [];
    if (onCopyLink) {
      actions.push({
        icon: 'link',
        label: labels.copyLink,
        onClick: () => {
          onCopyLink(item);
          setCopied(item.id);
          setAction(-1);
        },
      });
    }
    if (onPinChange) {
      actions.push(
        item.pinned
          ? { icon: 'push-pin-slash', label: labels.unpin, onClick: () => onPinChange(item, false) }
          : { icon: 'push-pin', label: labels.pin, onClick: () => onPinChange(item, true) },
      );
    }
    return actions;
  };

  const choose = (item: CommandMenuItem) => {
    onSelect(item);
    onOpenChange(false);
  };

  const move = (to: number) => {
    setActive(Math.max(0, Math.min(to, items.length - 1)));
    setAction(-1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const actions = current ? actionsOf(current) : [];
    const field = event.currentTarget;
    if (event.key === 'ArrowDown') {
      move(at + 1);
    } else if (event.key === 'ArrowUp') {
      move(at - 1);
    } else if (event.key === 'Enter') {
      if (!current) {
        return;
      }
      const chosen = actions[action];
      if (chosen) {
        chosen.onClick();
      } else {
        // Through the row's own click, so a link row also goes where its link goes.
        document.getElementById(optionId(current))?.click();
      }
    } else if (event.key === 'ArrowRight') {
      // The Right arrow still moves the caret until it is at the end of the query.
      if (field.selectionStart !== field.value.length || copied === current?.id) {
        return;
      }
      setAction(Math.min(action + 1, actions.length - 1));
    } else if (event.key === 'ArrowLeft' && action >= 0) {
      setAction(action - 1);
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <BaseDialog.Root open={open} onOpenChange={next => onOpenChange(next)}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={floatingStyles.scrim} />
        <BaseDialog.Popup
          aria-label={labels.search}
          initialFocus={input}
          className={`${floatingStyles.floating({ kind: 'panel' })} ${commandMenuStyles.popup}`}
        >
          <label className={commandMenuStyles.search}>
            <Icon name="magnifying-glass" />
            <input
              ref={input}
              className={commandMenuStyles.input}
              role="combobox"
              aria-expanded
              aria-controls={`${id}-results`}
              aria-activedescendant={
                current && showing === 'results' ? optionId(current) : undefined
              }
              aria-label={labels.search}
              placeholder={labels.placeholder}
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={event => {
                onQueryChange(event.target.value);
                move(0);
              }}
              onKeyDown={onKeyDown}
            />
            <Kbd>esc</Kbd>
          </label>
          {tabs && tab !== undefined ? (
            // A tab picked with the pointer hands focus back to the query, so typing carries on.
            <div className={commandMenuStyles.tabs} onClick={() => input.current?.focus()}>
              <MenuTabs
                value={tab}
                onValueChange={next => {
                  onTabChange?.(next);
                  move(0);
                }}
                label={labels.tabs}
                tabs={tabs.map(item => ({ ...item, countChip: true }))}
              />
            </div>
          ) : null}
          <Scroller className={commandMenuStyles.resultsScroll} focusable={false}>
            <div
              id={`${id}-results`}
              role="listbox"
              tabIndex={-1}
              aria-label={labels.results}
              aria-busy={loading}
              className={commandMenuStyles.results}
              data-keyboard=""
              // Clicking a result must not take focus from the query.
              onMouseDown={event => event.preventDefault()}
            >
              {showing === 'loading'
                ? skeleton.map((length, index) => (
                    <MenuSkeletonRow key={index} lines="two" length={length} />
                  ))
                : null}
              {showing === 'none' ? (
                <MenuEmptyState
                  icon="magnifying-glass"
                  title={labels.nothingMatches.title(query.trim())}
                >
                  {labels.nothingMatches.body}
                </MenuEmptyState>
              ) : null}
              {showing === 'idle' ? (
                <MenuEmptyState icon="push-pin" title={labels.noPins.title}>
                  {labels.noPins.body}
                </MenuEmptyState>
              ) : null}
              {showing === 'results'
                ? groups.map(group =>
                    group.items.length === 0 ? null : (
                      <div
                        key={group.label}
                        role="group"
                        aria-label={group.label}
                        className={commandMenuStyles.group}
                      >
                        <MenuSectionHead>{group.label}</MenuSectionHead>
                        {group.items.map(item => {
                          const isActive = item.id === current?.id;
                          const isCopied = item.id === copied;
                          return rowElement(
                            item,
                            item.id,
                            {
                              id: optionId(item),
                              role: 'option',
                              tabIndex: -1,
                              'aria-selected': isActive,
                              ...rowAttributes({}),
                              ...(isActive ? { 'data-highlighted': '' } : {}),
                              onPointerMove: () => {
                                if (!isActive) {
                                  move(items.indexOf(item));
                                }
                              },
                              onClick: (event: MouseEvent<HTMLElement>) => {
                                if (isPlainClick(event)) {
                                  choose(item);
                                }
                              },
                            },
                            <RowContent
                              icon={item.icon}
                              subtitle={item.subtitle}
                              type={isCopied ? labels.linkCopied : item.type}
                              end={
                                isCopied ? (
                                  <span className={commandMenuStyles.copied}>
                                    <Icon name="check" />
                                  </span>
                                ) : (
                                  <ItemEnd
                                    actions={actionsOf(item) as never}
                                    activeAction={isActive ? action : undefined}
                                  />
                                )
                              }
                            >
                              {item.title}
                            </RowContent>,
                          );
                        })}
                      </div>
                    ),
                  )
                : null}
            </div>
          </Scroller>
          <MenuFooter
            hints={[
              { keys: ['↑', '↓'], label: labels.hints.navigate },
              { keys: ['↵'], label: labels.hints.open },
              { keys: ['→'], label: labels.hints.actions },
              { keys: ['esc'], label: labels.hints.close },
            ]}
          />
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
