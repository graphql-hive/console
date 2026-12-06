import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type MutableRefObject,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { Button } from '../button/button';
import { Count } from '../count/count';
import { Dialog } from '../dialog/dialog';
import { Icon, type IconName } from '../icon/icon';
import { isPlainClick, rowElement, type RowLink } from '../link/row-link';
import { ItemEnd, Menu, rowAttributes, RowContent } from '../menu/menu';
import { MenuEmptyState, MenuFooter } from '../menu/menu-panel';
import { Scroller } from '../scroll-area/scroll-area';
import { SegmentedControl } from '../segmented-control/segmented-control';
import { Tooltip } from '../tooltip/tooltip';
import { menuStyles } from '../menu/menu.css';
import { navigatorStyles } from './navigator.css';
import { pinsStyles } from './pins.css';

export type NavigatorPin = RowLink & {
  id: string;
  icon: IconName;
  title: string;
  subtitle?: string;
  /** What kind of thing it is, such as Target or Insights view. */
  type?: string;
  /** Where it lives, for Show by Project and Target. Leave both out for an organization page. */
  project?: string;
  target?: string;
};

export type NavigatorPinGroup = { id: string; name: string; pins: readonly NavigatorPin[] };

export type NavigatorPinsLabels = {
  /** The view's title, such as "Pinned". */
  title: string;
  /** Names the title button for assistive technology, such as "Pinned. Back to places". */
  back: string;
  /** The name of the pins that are in no group. */
  ungrouped: string;
  nothingPinned: { title: string; body: string };
  showBy: string;
  showByOptions: { groups: string; project: string; target: string };
  newGroup: string;
  /** The tip on New group while Show by isn't Groups. */
  newGroupDisabled: string;
  /** Names the new group's field for assistive technology. */
  nameNewGroup: string;
  /** In an empty group. */
  dragPinsHere: string;
  /** In the row's type for a moment after copying. */
  linkCopied: string;
  copyLink: (pin: string) => string;
  unpin: (pin: string) => string;
  /** Names a group's `···` button, such as "On-call actions". */
  groupActions: (group: string) => string;
  rename: string;
  /** Names the rename field, such as "Rename On-call". */
  renameGroup: (group: string) => string;
  /** The turned-off Share with team row: its title, its second line and the word at its end. */
  share: { label: string; subtitle: string; note: string };
  deleteGroup: string;
  /** Under Delete group, such as "Also removes its 3 pins". `pins` can be 0. */
  deleteGroupSubtitle: (pins: number) => string;
  deleteDialog: {
    title: (group: string) => string;
    /** Such as "Its 3 pins are removed with it." `pins` can be 0. */
    body: (pins: number) => string;
    cancel: string;
    confirm: string;
  };
};

export type NavigatorPins = {
  labels: NavigatorPinsLabels;
  /** Pins in no group. A page pinned from the toolbar lands here. */
  ungrouped: readonly NavigatorPin[];
  /** The person's own groups, in their order. */
  groups: readonly NavigatorPinGroup[];
  /** The keys that open Pinned from places, shown on the Pinned bar. */
  keys?: readonly string[];
  /** A pin was opened. The panel closes. */
  onOpen: (pin: NavigatorPin) => void;
  onUnpin: (pin: NavigatorPin) => void;
  onCopyLink?: (pin: NavigatorPin) => void;
  onCreateGroup: (name: string) => void;
  onRenameGroup: (group: NavigatorPinGroup, name: string) => void;
  /** The person confirmed deleting the group and its pins. */
  onDeleteGroup: (group: NavigatorPinGroup) => void;
  /**
   * A pin was dragged somewhere else. `group` is the group's id, or nothing for Ungrouped, and
   * `index` is its place among the other pins there. Leave it out and pins can't be dragged.
   */
  onMovePin?: (pin: NavigatorPin, to: { group?: string; index: number }) => void;
  /** A group was dragged to `index` among the other groups. Leave it out and groups can't be dragged. */
  onMoveGroup?: (group: NavigatorPinGroup, index: number) => void;
};

export const countPins = (pins: NavigatorPins): number =>
  pins.ungrouped.length + pins.groups.reduce((sum, group) => sum + group.pins.length, 0);

type ShowBy = 'groups' | 'project' | 'target';

type Drag = { pin: NavigatorPin; group?: never } | { group: NavigatorPinGroup; pin?: never };

/** Where the dragged thing would land: in `card` (a group's id, or '' for Ungrouped), before `before`. */
type Drop = { card?: string; before?: string };

const firstBelow = (items: HTMLElement[], y: number): HTMLElement | undefined =>
  items.find(item => {
    const box = item.getBoundingClientRect();
    return y < box.top + box.height / 2;
  });

type Card = { key: string; name: string; pins: readonly NavigatorPin[]; group?: NavigatorPinGroup };

function arrange(pins: NavigatorPins, by: ShowBy, organization: string): Card[] {
  const labels = pins.labels;
  if (by === 'groups') {
    return [
      { key: 'ungrouped', name: labels.ungrouped, pins: pins.ungrouped },
      ...pins.groups.map(group => ({ key: group.id, name: group.name, pins: group.pins, group })),
    ];
  }
  const cards = new Map<string, NavigatorPin[]>();
  for (const pin of [...pins.ungrouped, ...pins.groups.flatMap(group => group.pins)]) {
    const name =
      by === 'target' && pin.project && pin.target
        ? `${pin.project} / ${pin.target}`
        : (pin.project ?? organization);
    cards.set(name, [...(cards.get(name) ?? []), pin]);
  }
  return [...cards].map(([name, list]) => ({ key: name, name, pins: list }));
}

type NameFieldProps = {
  input: MutableRefObject<HTMLInputElement | null>;
  name: string;
  label: string;
  onCommit: (name: string) => void;
  onCancel: () => void;
};

function NameField({ input, name, label, onCommit, onCancel }: NameFieldProps): ReactElement {
  const done = useRef(false);
  const [text, setText] = useState(name);

  // In the same commit that removes the header's button, so focus never falls out of the panel.
  useLayoutEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, [input]);

  const finish = (commit: boolean) => {
    if (done.current) {
      return;
    }
    done.current = true;
    const next = input.current?.value.trim() ?? '';
    if (commit && next) {
      onCommit(next);
    } else {
      onCancel();
    }
  };

  return (
    <span className={pinsStyles.nameSizer}>
      <span className={pinsStyles.nameMirror} aria-hidden>
        {text}
      </span>
      <input
        ref={input}
        className={pinsStyles.nameField}
        aria-label={label}
        defaultValue={name}
        size={1}
        onChange={event => setText(event.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={event => {
          event.stopPropagation();
          if (event.key === 'Enter') {
            finish(true);
          } else if (event.key === 'Escape') {
            finish(false);
          }
        }}
      />
    </span>
  );
}

type PinsViewProps = {
  pins: NavigatorPins;
  /** The Navigator's key hints, shared with its other views. */
  hints: { move: string; unpin: string; open: string; back: string; searchEverything: string };
  organization: string;
  searchKeys?: readonly string[];
  initialFocus: MutableRefObject<HTMLElement | null>;
  close: () => void;
  onBack: () => void;
};

/** The Navigator's Pinned view: the person's pins in this organization, in their groups. */
export function PinsView({
  pins,
  hints,
  organization,
  searchKeys,
  initialFocus,
  close,
  onBack,
}: PinsViewProps): ReactElement {
  const labels = pins.labels;
  const root = useRef<HTMLDivElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const nameField = useRef<HTMLInputElement | null>(null);
  const [by, setBy] = useState<ShowBy>('groups');
  const [closed, setClosed] = useState<readonly string[]>([]);
  // The id of the group being renamed, or `new` for the one being created.
  const [naming, setNaming] = useState<string>();
  const [menu, setMenu] = useState<string>();
  const [deleting, setDeleting] = useState<NavigatorPinGroup>();
  const [highlight, setHighlight] = useState<string>();
  const [copied, setCopied] = useState<string>();
  const [drag, setDrag] = useState<Drag>();
  const [drop, setDrop] = useState<Drop>();
  const dropped = useRef<{ x: number; y: number; pin?: string }>();

  const total = countPins(pins);
  const cards = arrange(pins, by, organization);
  const editable = by === 'groups';
  const nothing = total === 0 && pins.groups.length === 0 && naming === undefined;
  const firstPin = cards.find(card => !closed.includes(card.key) && card.pins.length > 0)?.pins[0];

  const pinsIn = (card: string | undefined) =>
    card ? (pins.groups.find(group => group.id === card)?.pins ?? []) : pins.ungrouped;
  const after = <Item extends { id: string }>(list: readonly Item[], id: string) =>
    list[list.findIndex(item => item.id === id) + 1]?.id;
  // A drop that would put the thing back where it already is.
  const idle =
    !drag ||
    !drop ||
    (drag.pin
      ? pinsIn(drop.card).some(pin => pin.id === drag.pin.id) &&
        (drop.before === drag.pin.id || drop.before === after(pinsIn(drop.card), drag.pin.id))
      : drop.before === drag.group.id || drop.before === after(pins.groups, drag.group.id));

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!drag) {
      return;
    }
    let next: Drop | undefined;
    if (drag.pin) {
      const card = (event.target as HTMLElement).closest<HTMLElement>('[data-card]');
      if (card) {
        const rows = [...card.querySelectorAll<HTMLElement>('[data-pin]')];
        next = { card: card.dataset.card, before: firstBelow(rows, event.clientY)?.dataset.pin };
      }
    } else {
      const groups = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-card]')];
      next = { before: firstBelow(groups.slice(1), event.clientY)?.dataset.card };
    }
    if (next) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    }
    setDrop(now => (now?.card === next?.card && now?.before === next?.before ? now : next));
  };

  const endDrag = () => {
    setDrag(undefined);
    setDrop(undefined);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (drag && drop && !idle) {
      const others = (drag.pin ? pinsIn(drop.card) : pins.groups).filter(
        item => item.id !== (drag.pin ?? drag.group).id,
      );
      const at = others.findIndex(item => item.id === drop.before);
      const index = at === -1 ? others.length : at;
      if (drag.pin) {
        pins.onMovePin?.(drag.pin, { group: drop.card || undefined, index });
      } else {
        pins.onMoveGroup?.(drag.group, index);
      }
    }
    dropped.current = { x: event.clientX, y: event.clientY, pin: drag?.pin?.id };
    endDrag();
  };

  // After a drop the pointer rests on a row without having moved onto it, so no pointer event
  // says so. The row under it takes the hover look, or else the pin that was dropped.
  useLayoutEffect(() => {
    const at = dropped.current;
    if (!at) {
      return;
    }
    dropped.current = undefined;
    const under = document.elementFromPoint(at.x, at.y)?.closest<HTMLElement>('[data-pin]');
    const row = under ?? rowsIn().find(item => item.dataset.pin === at.pin);
    // Set as well as focused: a row that kept the focus through the drag gets no focus event.
    setHighlight(row?.dataset.pin);
    row?.focus({ preventScroll: true });
  });

  const rowsIn = () => [...(root.current?.querySelectorAll<HTMLElement>('[data-pin]') ?? [])];

  useLayoutEffect(() => {
    const first = rowsIn()[0] ?? backButton.current;
    initialFocus.current = first ?? null;
    first?.focus();
  }, []);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(undefined), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const unpin = (pin: NavigatorPin) => {
    const rows = rowsIn();
    const at = rows.findIndex(row => row.dataset.pin === pin.id);
    (rows[at + 1] ?? rows[at - 1] ?? backButton.current)?.focus();
    pins.onUnpin(pin);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Menus and the dialog are portaled out of the panel but still bubble through it.
    if (!root.current?.contains(event.target as Node)) {
      return;
    }
    if (event.key === 'Escape') {
      event.stopPropagation();
      onBack();
      return;
    }
    const rows = rowsIn();
    const at = rows.indexOf(event.target as HTMLElement);
    if (at === -1) {
      if (event.key === 'ArrowDown' && event.target === backButton.current && rows[0]) {
        event.preventDefault();
        rows[0].focus();
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      rows[Math.min(at + 1, rows.length - 1)]?.focus();
    } else if (event.key === 'ArrowUp') {
      (at === 0 ? backButton.current : rows[at - 1])?.focus();
    } else if (event.key === 'Home') {
      rows[0]?.focus();
    } else if (event.key === 'End') {
      rows[rows.length - 1]?.focus();
    } else {
      return;
    }
    event.preventDefault();
  };

  const movable = editable && pins.onMovePin !== undefined;

  const row = (pin: NavigatorPin) => {
    const open = () => {
      pins.onOpen(pin);
      close();
    };
    const onCopyLink = pins.onCopyLink;
    return rowElement(
      pin,
      pin.id,
      {
        role: 'menuitem',
        tabIndex: highlight === pin.id || (highlight === undefined && pin === firstPin) ? 0 : -1,
        'data-pin': pin.id,
        ...(movable ? { 'data-movable': '' } : {}),
        ...(drag?.pin?.id === pin.id ? { 'data-dragging': '' } : {}),
        className: `${rowAttributes({}).className} ${pinsStyles.pin}`,
        ...(highlight === pin.id ? { 'data-highlighted': '' } : {}),
        onFocus: () => setHighlight(pin.id),
        onBlur: (event: FocusEvent<HTMLElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setHighlight(now => (now === pin.id ? undefined : now));
          }
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
          // Set here too: a row that kept the focus through a drag gets no focus event.
          if (highlight !== pin.id) {
            setHighlight(pin.id);
            event.currentTarget.focus({ preventScroll: true });
          }
        },
        onPointerLeave: () => setHighlight(now => (now === pin.id ? undefined : now)),
        onClick: (event: MouseEvent<HTMLElement>) => {
          if (isPlainClick(event)) {
            open();
          }
        },
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
          if (event.target !== event.currentTarget) {
            return;
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            // Through the row's own click, so a link row also goes where its link goes.
            event.currentTarget.click();
          } else if (event.key === 'Backspace' || event.key === 'Delete') {
            event.preventDefault();
            unpin(pin);
          }
        },
      },
      <>
        <RowContent
          start={
            <span className={menuStyles.lead}>
              <span className={pinsStyles.leadIcon}>
                <Icon name={pin.icon} />
              </span>
              {movable ? (
                <span
                  className={pinsStyles.grip}
                  draggable
                  onDragStart={event => {
                    const row = event.currentTarget.closest<HTMLElement>('[data-pin]');
                    if (row) {
                      const box = row.getBoundingClientRect();
                      event.dataTransfer.setDragImage(
                        row,
                        event.clientX - box.left,
                        event.clientY - box.top,
                      );
                    }
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', pin.title);
                    setDrag({ pin });
                  }}
                  onDragEnd={endDrag}
                  // The grip only drags. A click on it doesn't open the pin.
                  onClick={event => event.stopPropagation()}
                >
                  <Icon name="dots-six-vertical" />
                </span>
              ) : null}
            </span>
          }
          subtitle={pin.subtitle}
          type={copied === pin.id ? labels.linkCopied : pin.type}
          end={
            <ItemEnd
              actions={
                onCopyLink
                  ? [
                      {
                        icon: copied === pin.id ? 'check' : 'link',
                        label: labels.copyLink(pin.title),
                        onClick: () => {
                          onCopyLink(pin);
                          setCopied(pin.id);
                        },
                      },
                      {
                        icon: 'push-pin-slash',
                        label: labels.unpin(pin.title),
                        onClick: () => unpin(pin),
                      },
                    ]
                  : [
                      {
                        icon: 'push-pin-slash',
                        label: labels.unpin(pin.title),
                        onClick: () => unpin(pin),
                      },
                    ]
              }
            />
          }
        >
          {pin.title}
        </RowContent>
      </>,
    );
  };

  const header = (card: Card, open: boolean) => {
    const group = editable ? card.group : undefined;
    if (!group) {
      return (
        <div className={pinsStyles.header}>
          <span className={pinsStyles.fixedName}>
            <span className={pinsStyles.caret} />
            <span className={pinsStyles.name}>{card.name}</span>
            <Count>{card.pins.length}</Count>
          </span>
        </div>
      );
    }
    const toggle = () =>
      setClosed(now => (open ? [...now, card.key] : now.filter(key => key !== card.key)));
    const caret = (
      <span className={pinsStyles.caret}>
        <Icon name={open ? 'caret-down' : 'caret-right'} size={12} />
      </span>
    );
    return (
      <div
        className={pinsStyles.header}
        draggable={pins.onMoveGroup !== undefined && naming !== group.id}
        onDragStart={event => {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', group.name);
          setDrag({ group });
        }}
        onDragEnd={endDrag}
        onContextMenu={event => {
          event.preventDefault();
          setMenu(group.id);
        }}
      >
        {naming === group.id ? (
          <span className={pinsStyles.fixedName}>
            {caret}
            <NameField
              input={nameField}
              name={group.name}
              label={labels.renameGroup(group.name)}
              onCommit={next => {
                setNaming(undefined);
                if (next !== group.name) {
                  pins.onRenameGroup(group, next);
                }
              }}
              onCancel={() => setNaming(undefined)}
            />
            <Count>{group.pins.length}</Count>
          </span>
        ) : (
          <button
            type="button"
            className={pinsStyles.toggle}
            aria-expanded={open}
            onClick={toggle}
            onDoubleClick={() => setNaming(group.id)}
          >
            {caret}
            <span className={pinsStyles.name}>{group.name}</span>
            <Count>{group.pins.length}</Count>
          </button>
        )}
        <Menu
          align="end"
          open={menu === group.id}
          onOpenChange={next => setMenu(next ? group.id : undefined)}
          // Rename hands focus to the name field instead of back to the button.
          finalFocus={() => nameField.current ?? true}
          trigger={
            <button
              type="button"
              className={pinsStyles.more}
              aria-label={labels.groupActions(group.name)}
            >
              <Icon name="dots-three" />
            </button>
          }
          items={[
            {
              type: 'group',
              label: group.name,
              items: [
                {
                  label: labels.rename,
                  icon: 'pencil-simple',
                  onSelect: () => setNaming(group.id),
                },
              ],
            },
            { type: 'divider' },
            {
              label: labels.share.label,
              icon: 'users',
              disabled: true,
              subtitle: labels.share.subtitle,
              typeLabel: labels.share.note,
            },
            { type: 'divider' },
            {
              label: labels.deleteGroup,
              icon: 'x',
              tone: 'danger',
              subtitle: labels.deleteGroupSubtitle(group.pins.length),
              onSelect: () => setDeleting(group),
            },
          ]}
        />
      </div>
    );
  };

  const newGroup = (
    <Button
      variant="secondary"
      size="sm"
      icon="plus"
      disabled={!editable}
      focusableWhenDisabled
      onClick={() => setNaming('new')}
    >
      {labels.newGroup}
    </Button>
  );

  return (
    <div ref={root} onKeyDown={onKeyDown}>
      <button
        ref={backButton}
        type="button"
        className={navigatorStyles.organization}
        aria-label={labels.back}
        onClick={onBack}
      >
        <span className={navigatorStyles.pinnedArrow}>
          <Icon name="caret-left" />
        </span>
        {labels.title}
        <Count>{total}</Count>
      </button>
      {nothing ? (
        <Scroller className={pinsStyles.listScroll} focusable={false}>
          <div className={pinsStyles.list}>
            <MenuEmptyState icon="push-pin" title={labels.nothingPinned.title}>
              {labels.nothingPinned.body}
            </MenuEmptyState>
          </div>
        </Scroller>
      ) : (
        <>
          <div className={pinsStyles.controls}>
            <span className={pinsStyles.showBy}>{labels.showBy}</span>
            <SegmentedControl
              size="sm"
              aria-label={labels.showBy}
              value={by}
              onValueChange={next => setBy(next as ShowBy)}
              options={[
                { value: 'groups', label: labels.showByOptions.groups },
                { value: 'project', label: labels.showByOptions.project },
                { value: 'target', label: labels.showByOptions.target },
              ]}
            />
            <span className={pinsStyles.spacer} />
            {editable ? newGroup : <Tooltip content={labels.newGroupDisabled}>{newGroup}</Tooltip>}
          </div>
          <Scroller className={pinsStyles.listScroll} focusable={false}>
            <div
              className={pinsStyles.list}
              role="menu"
              tabIndex={-1}
              aria-label={labels.title}
              onDragOver={onDragOver}
              onDragLeave={event => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDrop(undefined);
                }
              }}
              onDrop={onDrop}
            >
              {cards.map((card, index) => {
                const open = !editable || !card.group || !closed.includes(card.key);
                const id = card.group?.id ?? '';
                const target = drag?.pin !== undefined && drop?.card === id;
                const line = (before: string | undefined) =>
                  target && !idle && drop.before === before ? (
                    <div key="insertion" className={pinsStyles.insertion} />
                  ) : null;
                return [
                  drag?.group && !idle && drop?.before === id ? (
                    <div key="insertion" className={pinsStyles.groupInsertion} />
                  ) : null,
                  <div
                    key={card.key}
                    role="group"
                    aria-label={card.name}
                    className={`${menuStyles.group.highlight} ${pinsStyles.card}`}
                    {...(editable ? { 'data-card': id } : {})}
                    {...(open ? {} : { 'data-collapsed': '' })}
                    {...(target ? { 'data-drop-target': '' } : {})}
                    {...(drag?.group && drag.group.id === card.group?.id
                      ? { 'data-dragging': '' }
                      : {})}
                  >
                    {header(card, open)}
                    {!open ? null : card.pins.length > 0 ? (
                      <div className={pinsStyles.rows}>
                        {card.pins.flatMap(pin => [line(pin.id), row(pin)])}
                        {line(undefined)}
                      </div>
                    ) : (
                      <div className={pinsStyles.dropArea}>{labels.dragPinsHere}</div>
                    )}
                  </div>,
                  // A new group starts under Ungrouped, where the eye already is.
                  editable && index === 0 && naming === 'new' ? (
                    <div key="new" className={`${menuStyles.group.highlight} ${pinsStyles.card}`}>
                      <div className={pinsStyles.header}>
                        <span className={pinsStyles.fixedName}>
                          <span className={pinsStyles.caret}>
                            <Icon name="caret-down" size={12} />
                          </span>
                          <NameField
                            input={nameField}
                            name={labels.newGroup}
                            label={labels.nameNewGroup}
                            onCommit={next => {
                              setNaming(undefined);
                              pins.onCreateGroup(next);
                            }}
                            onCancel={() => setNaming(undefined)}
                          />
                          <Count>0</Count>
                        </span>
                      </div>
                      <div className={pinsStyles.dropArea}>{labels.dragPinsHere}</div>
                    </div>
                  ) : null,
                ];
              })}
              {drag?.group && !idle && drop?.before === undefined ? (
                <div className={pinsStyles.groupInsertion} />
              ) : null}
            </div>
          </Scroller>
        </>
      )}
      <MenuFooter
        hints={[
          { keys: ['↑', '↓'], label: hints.move },
          !nothing && { keys: ['⌫'], label: hints.unpin },
          { keys: ['↵'], label: hints.open },
          { keys: ['esc'], label: hints.back },
        ]}
        endHint={searchKeys ? { keys: searchKeys, label: hints.searchEverything } : undefined}
      />
      <Dialog
        alert
        open={deleting !== undefined}
        onOpenChange={next => {
          if (!next) {
            setDeleting(undefined);
          }
        }}
        title={labels.deleteDialog.title(deleting?.name ?? '')}
        actions={[
          {
            label: labels.deleteDialog.cancel,
            variant: 'secondary',
            onClick: () => setDeleting(undefined),
          },
          {
            label: labels.deleteDialog.confirm,
            variant: 'danger',
            onClick: () => {
              if (deleting) {
                pins.onDeleteGroup(deleting);
              }
              setDeleting(undefined);
            },
          },
        ]}
      >
        {labels.deleteDialog.body(deleting?.pins.length ?? 0)}
      </Dialog>
    </div>
  );
}
