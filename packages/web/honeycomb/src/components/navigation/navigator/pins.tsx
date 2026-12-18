import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type MutableRefObject,
  type PointerEvent,
  type ReactElement,
} from 'react';
import {
  Button,
  Count,
  DisclosureCaret,
  Icon,
  isPlainClick,
  ItemEnd,
  Menu,
  MenuEmptyState,
  MenuFooter,
  rowAttributes,
  RowContent,
  rowElement,
  SegmentedControl,
  Tooltip,
  useCopied,
  useInlineRename,
  type IconName,
  type RowLink,
} from '@graphql-hive/honeycomb-primitives';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { ConfirmDialog } from '../../floating/confirm-dialog/confirm-dialog';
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
  /** Read after a pin or a group that can be moved: the keys that move it. */
  moveHint: string;
  /** Said after the keys moved a pin, such as "Checks moved to 2 of 5 in On-call". */
  moved: (pin: string, place: number, total: number, group: string) => string;
  /** Said after the keys moved a group, such as "On-call moved to 1 of 3". */
  movedGroup: (group: string, place: number, total: number) => string;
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

/** How far a pressed pointer travels before it is a drag and not a click. */
const slop = 4;
/** How near the list's top or bottom edge a held pin scrolls it. */
const scrollEdge = 40;

type Drag = { pin: NavigatorPin; group?: never } | { group: NavigatorPinGroup; pin?: never };

/** Where the dragged thing would land: in `card` (a group's id, or '' for Ungrouped), before `before`. */
type Drop = { card?: string; before?: string };

/** One press of a pointer, from the press to the drop. */
type Session = {
  drag: Drag;
  /** The row or header that is dragged. */
  source: HTMLElement;
  pointerId: number;
  startX: number;
  startY: number;
  /** Where in the source the pointer took hold. */
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
  /** A copy of the source that follows the pointer once the drag has begun. */
  ghost?: HTMLElement;
  /** Where the browser puts the copy before it is moved. */
  originX: number;
  originY: number;
  scroller?: HTMLElement;
  frame?: number;
};

const sameDrop = (a: Drop | undefined, b: Drop | undefined) =>
  a?.card === b?.card && a?.before === b?.before && (a === undefined) === (b === undefined);

const pinsIn = (pins: NavigatorPins, card: string | undefined) =>
  card ? (pins.groups.find(group => group.id === card)?.pins ?? []) : pins.ungrouped;

const after = <Item extends { id: string }>(list: readonly Item[], id: string) =>
  list[list.findIndex(item => item.id === id) + 1]?.id;

/** A drop that would put the thing back where it already is. */
const isIdle = (pins: NavigatorPins, drag: Drag | undefined, drop: Drop | undefined): boolean =>
  !drag ||
  !drop ||
  (drag.pin
    ? pinsIn(pins, drop.card).some(pin => pin.id === drag.pin.id) &&
      (drop.before === drag.pin.id || drop.before === after(pinsIn(pins, drop.card), drag.pin.id))
    : drop.before === drag.group.id || drop.before === after(pins.groups, drag.group.id));

const scrollerOf = (element: HTMLElement | null): HTMLElement | undefined => {
  for (let node = element?.parentElement; node; node = node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) {
      return node;
    }
  }
  return undefined;
};

const swallow = (event: Event) => {
  event.stopPropagation();
  event.preventDefault();
};

/** A drag ends with a click on whatever the pointer was let go over. That click does nothing. */
const swallowClick = () => {
  window.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', swallow, true), 0);
};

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
  const [text, setText] = useState(name);
  const keys = useInlineRename(next => (next ? onCommit(next) : onCancel()));

  // In the same commit that removes the header's button, so focus never falls out of the panel.
  useLayoutEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, [input]);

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
        {...keys}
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
  const list = useRef<HTMLDivElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const nameField = useRef<HTMLInputElement | null>(null);
  const [by, setBy] = useState<ShowBy>('groups');
  const [closed, setClosed] = useState<readonly string[]>([]);
  // The id of the group being renamed, or `new` for the one being created.
  const [naming, setNaming] = useState<string>();
  const [menu, setMenu] = useState<string>();
  const [deleting, setDeleting] = useState<NavigatorPinGroup>();
  const [highlight, setHighlight] = useState<string>();
  const [copied, markCopied] = useCopied<string>();
  // The action the keyboard is on in a row's end, by the row's pin.
  const [action, setAction] = useState<{ pin: string; index: number }>();
  const [said, setSaid] = useState('');
  const hintId = useId();
  /** What the keys just moved. It keeps the focus when its element is put somewhere else. */
  const keep = useRef<{ pin: string } | { group: string }>();
  const [drag, setDrag] = useState<Drag>();
  const [drop, setDrop] = useState<Drop>();
  const dropped = useRef<{ x: number; y: number; pin?: string }>();
  const session = useRef<Session | undefined>(undefined);
  /** Where the drop stands, for the window's listeners. */
  const landing = useRef<Drop | undefined>(undefined);
  /** A drag was called off with the button still down. Its click is still to come. */
  const swallowNext = useRef(false);
  // The window's listeners outlive the render that added them, so they read what is current here.
  const now = useRef(pins);
  now.current = pins;

  const total = countPins(pins);
  const cards = arrange(pins, by, organization);
  const editable = by === 'groups';
  const nothing = total === 0 && pins.groups.length === 0 && naming === undefined;
  const firstPin = cards.find(card => !closed.includes(card.key) && card.pins.length > 0)?.pins[0];

  const idle = isIdle(pins, drag, drop);

  /** Where the pointer asks to drop, or `false` to keep the last place. */
  const dropUnder = (current: Session): Drop | undefined | false => {
    const under = document.elementFromPoint(current.x, current.y);
    if (!list.current || !under || !list.current.contains(under)) {
      return undefined;
    }
    if (current.drag.pin) {
      const card = under.closest<HTMLElement>('[data-card]');
      // Between two cards the last place stands, so the line can't flicker.
      if (!card) {
        return false;
      }
      const rows = [...card.querySelectorAll<HTMLElement>('[data-pin]')];
      return { card: card.dataset.card, before: firstBelow(rows, current.y)?.dataset.pin };
    }
    const groups = [...list.current.querySelectorAll<HTMLElement>('[data-card]')];
    return { before: firstBelow(groups.slice(1), current.y)?.dataset.card };
  };

  const track = (current: Session) => {
    if (current.ghost) {
      const left = current.x - current.offsetX - current.originX;
      const top = current.y - current.offsetY - current.originY;
      current.ghost.style.transform = `translate(${left}px, ${top}px) rotate(2deg)`;
    }
    const next = dropUnder(current);
    if (next !== false && !sameDrop(landing.current, next)) {
      landing.current = next;
      setDrop(next);
    }
  };

  /** The drag begins: a copy of the row or header leaves its place and follows the pointer. */
  const lift = (current: Session) => {
    const box = current.source.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = pinsStyles.ghost;
    ghost.style.width = `${box.width}px`;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    const copy = current.source.cloneNode(true) as HTMLElement;
    // The copy is a picture. Nothing looks it up by what the real one is.
    for (const node of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
      for (const name of ['id', 'data-pin', 'data-dragging', 'data-highlighted', 'tabindex']) {
        node.removeAttribute(name);
      }
    }
    ghost.append(copy);
    root.current?.append(ghost);
    // From wherever the browser put it, so it sits under the pointer inside a moved panel too.
    const origin = ghost.getBoundingClientRect();
    current.ghost = ghost;
    current.originX = origin.left;
    current.originY = origin.top;
    current.scroller = scrollerOf(list.current);
    setDrag(current.drag);
    current.frame = requestAnimationFrame(scrollNearEdge);
  };

  const finish = (commit: boolean) => {
    const current = session.current;
    if (!current) {
      return;
    }
    session.current = undefined;
    if (current.frame !== undefined) {
      cancelAnimationFrame(current.frame);
    }
    if (current.ghost) {
      current.ghost.remove();
      const all = now.current;
      const place = landing.current;
      const moved = current.drag;
      if (commit && place && !isIdle(all, moved, place)) {
        const others = (moved.pin ? pinsIn(all, place.card) : all.groups).filter(
          item => item.id !== (moved.pin ?? moved.group).id,
        );
        const at = others.findIndex(item => item.id === place.before);
        const index = at === -1 ? others.length : at;
        if (moved.pin) {
          all.onMovePin?.(moved.pin, { group: place.card || undefined, index });
        } else {
          all.onMoveGroup?.(moved.group, index);
        }
      }
      dropped.current = { x: current.x, y: current.y, pin: moved.pin?.id };
    }
    landing.current = undefined;
    setDrag(undefined);
    setDrop(undefined);
  };

  // Scrolls the list while a pin or a group is held near its top or bottom edge.
  const scrollNearEdge = () => {
    const current = session.current;
    if (!current?.ghost) {
      return;
    }
    const box = current.scroller?.getBoundingClientRect();
    if (current.scroller && box) {
      const over =
        Math.max(0, box.top + scrollEdge - current.y) -
        Math.max(0, current.y - (box.bottom - scrollEdge));
      if (over !== 0) {
        current.scroller.scrollBy(
          0,
          -Math.sign(over) * Math.ceil(Math.min(Math.abs(over), scrollEdge) / 4),
        );
        track(current);
      }
    }
    current.frame = requestAnimationFrame(scrollNearEdge);
  };

  /** A press that may become a drag. */
  const begin = (event: PointerEvent<HTMLElement>, moved: Drag, source: HTMLElement | null) => {
    // The main button of a mouse, a finger or a pen. Control-click on a Mac opens a menu.
    if (event.button !== 0 || event.ctrlKey || !event.isPrimary || session.current || !source) {
      return;
    }
    const box = source.getBoundingClientRect();
    session.current = {
      drag: moved,
      source,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - box.left,
      offsetY: event.clientY - box.top,
      x: event.clientX,
      y: event.clientY,
      originX: 0,
      originY: 0,
    };
  };

  useEffect(() => {
    const onPointerMove = (event: globalThis.PointerEvent) => {
      const current = session.current;
      if (!current || event.pointerId !== current.pointerId) {
        return;
      }
      current.x = event.clientX;
      current.y = event.clientY;
      if (!current.ghost) {
        if (Math.hypot(current.x - current.startX, current.y - current.startY) < slop) {
          return;
        }
        lift(current);
      }
      track(current);
    };
    const onPointerUp = (event: globalThis.PointerEvent) => {
      const current = session.current;
      if (current && event.pointerId === current.pointerId) {
        if (current.ghost) {
          swallowClick();
        }
        finish(true);
      } else if (swallowNext.current) {
        swallowNext.current = false;
        swallowClick();
      }
    };
    const onPointerCancel = (event: globalThis.PointerEvent) => {
      if (event.pointerId === session.current?.pointerId) {
        finish(false);
      }
    };
    const onKeyDownWindow = (event: globalThis.KeyboardEvent) => {
      // Escape calls the drag off and stops there: the panel stays on Pinned.
      if (event.key === 'Escape' && session.current?.ghost) {
        event.preventDefault();
        event.stopPropagation();
        swallowNext.current = true;
        finish(false);
      }
    };
    const onScroll = () => {
      if (session.current?.ghost) {
        track(session.current);
      }
    };
    const onBlur = () => finish(false);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('keydown', onKeyDownWindow, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('keydown', onKeyDownWindow, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('blur', onBlur);
      session.current?.ghost?.remove();
      if (session.current?.frame !== undefined) {
        cancelAnimationFrame(session.current.frame);
      }
    };
  }, []);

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
    const kept = keep.current;
    if (!kept) {
      return;
    }
    const element =
      'pin' in kept
        ? rowsIn().find(row => row.dataset.pin === kept.pin)
        : [...(root.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [])]
            .find(card => card.dataset.card === kept.group)
            ?.querySelector<HTMLElement>('button[aria-expanded]');
    if (element && document.activeElement !== element) {
      element.focus({ preventScroll: true });
    }
  });

  const movePin = (pin: NavigatorPin, step: 1 | -1) => {
    const at = cards.findIndex(card => card.pins.some(other => other.id === pin.id));
    const from = cards[at];
    if (!from) {
      return;
    }
    const place = from.pins.findIndex(other => other.id === pin.id);
    const within = place + step >= 0 && place + step < from.pins.length;
    const to = within ? from : cards[at + step];
    if (!to) {
      return;
    }
    const index = within ? place + step : step === 1 ? 0 : to.pins.length;
    keep.current = { pin: pin.id };
    // A pin that lands in a closed group would be out of sight, and out of reach of the keys.
    setClosed(nowClosed => nowClosed.filter(key => key !== to.key));
    pins.onMovePin?.(pin, { group: to.group?.id, index });
    setSaid(labels.moved(pin.title, index + 1, to.pins.length + (within ? 0 : 1), to.name));
  };

  const moveGroup = (group: NavigatorPinGroup, step: 1 | -1) => {
    const index = pins.groups.findIndex(other => other.id === group.id) + step;
    if (index < 0 || index >= pins.groups.length) {
      return;
    }
    keep.current = { group: group.id };
    pins.onMoveGroup?.(group, index);
    setSaid(labels.movedGroup(group.name, index + 1, pins.groups.length));
  };

  useLayoutEffect(() => {
    const first = rowsIn()[0] ?? backButton.current;
    initialFocus.current = first ?? null;
    first?.focus();
  }, []);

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
    if (event.altKey) {
      return;
    }
    keep.current = undefined;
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
    const copyLink = onCopyLink
      ? {
          icon: copied === pin.id ? ('check' as const) : ('link' as const),
          label: labels.copyLink(pin.title),
          onClick: () => {
            onCopyLink(pin);
            markCopied(pin.id);
          },
        }
      : undefined;
    const unpinAction = {
      icon: 'push-pin-slash' as const,
      label: labels.unpin(pin.title),
      onClick: () => unpin(pin),
    };
    const actions = copyLink ? ([copyLink, unpinAction] as const) : ([unpinAction] as const);
    const onAction = action?.pin === pin.id ? action.index : -1;
    return rowElement(
      pin,
      pin.id,
      {
        role: 'menuitem',
        tabIndex: highlight === pin.id || (highlight === undefined && pin === firstPin) ? 0 : -1,
        'data-pin': pin.id,
        ...(movable ? { 'data-movable': '', 'aria-describedby': hintId } : {}),
        ...(drag?.pin?.id === pin.id ? { 'data-dragging': '' } : {}),
        className: `${rowAttributes({}).className} ${pinsStyles.pin}`,
        ...(highlight === pin.id ? { 'data-highlighted': '' } : {}),
        onFocus: () => {
          setHighlight(pin.id);
          setAction(now => (now?.pin === pin.id ? now : undefined));
        },
        onBlur: (event: FocusEvent<HTMLElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setHighlight(now => (now === pin.id ? undefined : now));
          }
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
          // Set here too: a row that kept the focus through a drag gets no focus event.
          if (highlight !== pin.id && !session.current?.ghost) {
            setHighlight(pin.id);
            // A name being typed keeps the focus: taking it would end the rename.
            if (naming === undefined) {
              event.currentTarget.focus({ preventScroll: true });
            }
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
          if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
            if (movable) {
              event.preventDefault();
              event.stopPropagation();
              movePin(pin, event.key === 'ArrowDown' ? 1 : -1);
            }
          } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            setAction({ pin: pin.id, index: Math.min(onAction + 1, actions.length - 1) });
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            setAction(onAction > 0 ? { pin: pin.id, index: onAction - 1 } : undefined);
          } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            const pressed = actions[onAction];
            if (pressed) {
              pressed.onClick();
            } else {
              // Through the row's own click, so a link row also goes where its link goes.
              event.currentTarget.click();
            }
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
                  data-pin-grip=""
                  onPointerDown={event =>
                    begin(event, { pin }, event.currentTarget.closest<HTMLElement>('[data-pin]'))
                  }
                  // No text selection and no dragging of the row's link by the browser.
                  onMouseDown={event => event.preventDefault()}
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
          end={<ItemEnd actions={actions} activeAction={onAction === -1 ? undefined : onAction} />}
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
    const movableGroup = pins.onMoveGroup !== undefined && naming !== group.id;
    const caret = (
      <span className={pinsStyles.caret}>
        <DisclosureCaret open={open} size={12} />
      </span>
    );
    return (
      <div
        className={pinsStyles.header}
        {...(movableGroup ? { 'data-movable': '' } : {})}
        onPointerDown={event => {
          // A finger on a header scrolls the list. The ⋯ button is only a button.
          const held = event.target as HTMLElement;
          if (movableGroup && event.pointerType !== 'touch' && !held.closest('[data-more]')) {
            begin(event, { group }, event.currentTarget);
          }
        }}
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
            aria-describedby={movableGroup ? hintId : undefined}
            onClick={toggle}
            onDoubleClick={() => setNaming(group.id)}
            onKeyDown={event => {
              const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
              if (movableGroup && event.altKey && vertical) {
                event.preventDefault();
                event.stopPropagation();
                moveGroup(group, event.key === 'ArrowDown' ? 1 : -1);
              }
            }}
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
              data-more=""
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
    <div
      ref={root}
      className={pinsStyles.view}
      onKeyDown={onKeyDown}
      onPointerDown={() => {
        keep.current = undefined;
      }}
      {...(drag ? { 'data-dragging': '' } : {})}
    >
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
            {editable ? (
              newGroup
            ) : (
              <Tooltip content={labels.newGroupDisabled} describes>
                {newGroup}
              </Tooltip>
            )}
          </div>
          <Scroller className={pinsStyles.listScroll} focusable={false}>
            <div className={pinsStyles.list} ref={list}>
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
                      <div className={pinsStyles.rows} role="menu" aria-label={card.name}>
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
      <ConfirmDialog
        open={deleting !== undefined}
        title={labels.deleteDialog.title(deleting?.name ?? '')}
        labels={labels.deleteDialog}
        onCancel={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) {
            pins.onDeleteGroup(deleting);
          }
          setDeleting(undefined);
        }}
      >
        {labels.deleteDialog.body(deleting?.pins.length ?? 0)}
      </ConfirmDialog>
      <span id={hintId} hidden>
        {labels.moveHint}
      </span>
      <span className={pinsStyles.said} aria-live="polite">
        {said}
      </span>
    </div>
  );
}
