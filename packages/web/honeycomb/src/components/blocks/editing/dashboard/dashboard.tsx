import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from 'react';
import { Icon } from '../../../foundations/icon/icon';
import type { CardProps } from '../../../primitives/card/card';
import { dashboardStyles as styles } from './dashboard.css';

/** How much of a row a block takes: a quarter, a half, three quarters or all of it. */
export type DashboardSize = 's' | 'm' | 'l' | 'full';

export type DashboardBlock = {
  id: string;
  /** What the block is called, for its move handle: "Clients". */
  name: string;
  size: DashboardSize;
  /** The card style of the block in `content`, so the edit outline sits around its surface. */
  variant?: CardProps['variant'];
  /** The block itself. */
  content: ReactNode;
};

export type DashboardLabels = {
  /** Names a block's move handle: `name => "Move Clients"`. */
  move: (name: string) => string;
  /** How the handle works, read after its name: "Drag, or use the arrow keys." */
  moveHint: string;
  /** Read out after a move: `(name, position, total) => "Clients, 3 of 8"`. */
  moved: (name: string, position: number, total: number) => string;
};

export type DashboardProps = {
  labels: DashboardLabels;
  /** The layout: the blocks in reading order. They fill rows of four quarters, 32px apart. */
  blocks: readonly DashboardBlock[];
  /** Shows each block's outline and move handle, and the Add block tile. */
  editing?: boolean;
  /**
   * A block was dragged, or moved with the arrow keys, to `index` among the other blocks. Leave
   * it out and blocks can't be moved.
   */
  onMove?: (id: string, index: number) => void;
  /**
   * The tile after the last block while editing: "Add block". `ref` reaches the tile, to open a
   * panel beside it.
   */
  add?: { label: string; onClick: () => void; ref?: Ref<HTMLButtonElement> };
};

// Figma's Corner grip: seven columns of 2px dots, 4px apart, one dot shorter each column.
const dots = Array.from({ length: 7 }, (_, column) =>
  Array.from({ length: 7 - column }, (_, row) => ({ x: column * 4 + 1, y: row * 4 + 1 })),
).flat();

// A press becomes a drag once the pointer has gone this far, so a tap on the grip moves nothing.
const slop = 4;
// Within this many px of the scrolling page's top or bottom edge, a drag scrolls it.
const scrollEdge = 56;
const moveKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];

type Box = { left: number; top: number; width: number; height: number };

// Where the grid put an element, which a transform on it doesn't change.
const boxOf = (element: HTMLElement): Box => ({
  left: element.offsetLeft,
  top: element.offsetTop,
  width: element.offsetWidth,
  height: element.offsetHeight,
});

const holds = (box: Box, x: number, y: number) =>
  x >= box.left && x <= box.left + box.width && y >= box.top && y <= box.top + box.height;

const scrollerOf = (element: HTMLElement): HTMLElement | undefined => {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const overflow = getComputedStyle(parent).overflowY;
    if (
      (overflow === 'auto' || overflow === 'scroll') &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
  }
  return undefined;
};

type CornerGripProps = {
  label: string;
  hintId: string;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

/** The handle a block is moved by: dragged with a pointer, or focused and moved with the arrow keys. */
function CornerGrip({ label, hintId, onPointerDown, onKeyDown }: CornerGripProps): ReactElement {
  return (
    <button
      type="button"
      className={styles.grip}
      aria-label={label}
      aria-describedby={hintId}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <svg viewBox="0 0 26 26" aria-hidden>
        {dots.map(dot => (
          <circle key={`${dot.x}-${dot.y}`} cx={dot.x} cy={dot.y} r={1} />
        ))}
      </svg>
    </button>
  );
}

type DropSlotProps = { size: DashboardSize; height: number };

/** The empty place where the dragged block will land. The blocks beside it make room. */
function DropSlot({ size, height }: DropSlotProps): ReactElement {
  return <div className={styles.slot[size]} style={{ minHeight: height }} data-slot="" />;
}

type DashboardCellProps = {
  block: DashboardBlock;
  editing: boolean;
  /** The size the block had in the grid, kept while it follows the pointer. */
  lifted?: { width: number; height: number };
  grip?: CornerGripProps;
};

function DashboardCell({ block, editing, lifted, grip }: DashboardCellProps): ReactElement {
  const outline = block.variant === 'panel' ? 'panel' : 'flush';
  const off = editing ? {} : { 'data-off': '' };
  return (
    <div
      className={styles.cell[block.size]}
      style={lifted}
      data-block={block.id}
      {...(lifted ? { 'data-lifted': '' } : {})}
    >
      {/* First, so Tab reaches a block's handle before what is inside the block. */}
      {grip ? (
        <span className={styles.gripPlace[outline]} {...off}>
          <CornerGrip {...grip} />
        </span>
      ) : null}
      <div className={styles.content}>{block.content}</div>
      <span className={styles.outline[outline]} {...off} {...(grip ? { 'data-grip': '' } : {})} />
    </div>
  );
}

type SlottedProps = { slot?: DropSlotProps; children: ReactNode };

/** A block, with the drop slot before it when that is where the dragged block will land. */
function Slotted({ slot, children }: SlottedProps): ReactElement {
  return (
    <>
      {slot ? <DropSlot {...slot} /> : null}
      {children}
    </>
  );
}

type Drag = { id: string; width: number; height: number };

/** What a drag keeps between pointer events, outside React's state. */
type Session = {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  /** Where in the block the pointer took hold. */
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
  lifted: boolean;
  scroller?: HTMLElement;
  frame?: number;
};

/**
 * The blocks of a dashboard in rows of four quarters. While `editing`, each block shows a dashed
 * outline and a corner grip to move it by, and a drop slot shows where a dragged block will land.
 * The host holds the layout: it reorders `blocks` when `onMove` is called.
 */
export function Dashboard({
  labels,
  blocks,
  editing = false,
  onMove,
  add,
}: DashboardProps): ReactElement {
  const hintId = useId();
  const grid = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag>();
  const [drop, setDrop] = useState<number>();
  const [said, setSaid] = useState('');
  // The Add tile stays for its fade after editing ends.
  const [addShown, setAddShown] = useState(editing);
  if (editing && !addShown) {
    setAddShown(true);
  }
  const session = useRef<Session | undefined>(undefined);
  /** Where each block was after the last render, to slide it to where it is now. */
  const placed = useRef(new Map<string, Box>());
  /** How wide the grid was then. A resized grid moves every block, and nothing should slide. */
  const measured = useRef(0);
  /** The block to keep in view after a move by keyboard. */
  const follow = useRef<string | undefined>(undefined);

  const dragged = drag ? blocks.find(block => block.id === drag.id) : undefined;
  const from = dragged ? blocks.indexOf(dragged) : -1;
  const landing = drop ?? from;

  // The window's listeners outlive the render that added them, so they read what is current here.
  const now = useRef({ blocks, drop, from, onMove, labels });
  now.current = { blocks, drop, from, onMove, labels };

  const cellOf = (id: string) =>
    grid.current?.querySelector<HTMLElement>(`[data-block="${CSS.escape(id)}"]`) ?? undefined;

  /** The pointer in the grid's own coordinates. */
  const pointerInGrid = (current: Session) => {
    const box = grid.current!.getBoundingClientRect();
    return { x: current.x - box.left, y: current.y - box.top };
  };

  const placeLifted = (current: Session) => {
    const cell = cellOf(current.id);
    if (!cell || !grid.current) {
      return;
    }
    const { x, y } = pointerInGrid(current);
    // From wherever the browser put the lifted block, so it sits under the pointer in each of them.
    const left = x - current.offsetX - cell.offsetLeft;
    const top = y - current.offsetY - cell.offsetTop;
    cell.style.transform = `translate(${left}px, ${top}px) rotate(-2deg)`;
  };

  /** The place among the other blocks that the pointer asks for, or nothing to keep the last one. */
  const placeUnder = (current: Session): number | undefined => {
    if (!grid.current) {
      return undefined;
    }
    const { x, y } = pointerInGrid(current);
    const slot = grid.current.querySelector<HTMLElement>('[data-slot]');
    // Over the slot nothing changes, so the blocks that made room don't jump back.
    if (slot && holds(boxOf(slot), x, y)) {
      return undefined;
    }
    const rtl = getComputedStyle(grid.current).direction === 'rtl';
    const boxes = [
      ...grid.current.querySelectorAll<HTMLElement>('[data-block]:not([data-lifted])'),
    ].map(boxOf);
    const over = boxes.findIndex(box => holds(box, x, y));
    if (over !== -1) {
      const box = boxes[over]!;
      const firstHalf = x < box.left + box.width / 2 !== rtl;
      return firstHalf ? over : over + 1;
    }
    // Past the last block. Between two blocks the last place stands, so the slot can't flicker.
    const last = boxes.at(-1);
    const past =
      !last ||
      y > last.top + last.height ||
      (y >= last.top && (rtl ? x < last.left : x > last.left + last.width));
    return past ? boxes.length : undefined;
  };

  const track = (current: Session) => {
    placeLifted(current);
    const place = placeUnder(current);
    if (place !== undefined) {
      setDrop(place);
    }
  };

  const stop = () => {
    const current = session.current;
    if (current?.frame !== undefined) {
      cancelAnimationFrame(current.frame);
    }
    session.current = undefined;
    setDrag(undefined);
    setDrop(undefined);
  };

  /** Ends the drag. The block slides from where it was let go to its place. */
  const finish = (commit: boolean) => {
    const current = session.current;
    if (!current) {
      return;
    }
    if (current.lifted && grid.current) {
      const cell = cellOf(current.id);
      const { x, y } = pointerInGrid(current);
      if (cell) {
        placed.current.set(current.id, {
          left: x - current.offsetX,
          top: y - current.offsetY,
          width: cell.offsetWidth,
          height: cell.offsetHeight,
        });
        cell.style.transform = '';
      }
      const { drop: place, from: origin, onMove: move, blocks: all, labels: text } = now.current;
      const block = all.find(other => other.id === current.id);
      if (commit && block && place !== undefined && place !== origin) {
        move?.(current.id, place);
        setSaid(text.moved(block.name, place + 1, all.length));
      }
    }
    stop();
  };

  // Scrolls the page while a block is held near its top or bottom edge.
  const scrollNearEdge = () => {
    const current = session.current;
    if (!current?.lifted) {
      return;
    }
    const box = current.scroller?.getBoundingClientRect();
    const top = box?.top ?? 0;
    const bottom = box?.bottom ?? window.innerHeight;
    const over =
      Math.max(0, top + scrollEdge - current.y) - Math.max(0, current.y - (bottom - scrollEdge));
    if (over !== 0) {
      const by = -Math.sign(over) * Math.ceil(Math.min(Math.abs(over), scrollEdge) / 4);
      (current.scroller ?? window).scrollBy(0, by);
      track(current);
    }
    current.frame = requestAnimationFrame(scrollNearEdge);
  };

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const current = session.current;
      if (!current || event.pointerId !== current.pointerId) {
        return;
      }
      current.x = event.clientX;
      current.y = event.clientY;
      if (!current.lifted) {
        if (Math.hypot(current.x - current.startX, current.y - current.startY) < slop) {
          return;
        }
        const cell = cellOf(current.id);
        if (!cell) {
          return;
        }
        current.lifted = true;
        current.scroller = scrollerOf(cell);
        current.frame = requestAnimationFrame(scrollNearEdge);
        setDrag({ id: current.id, width: cell.offsetWidth, height: cell.offsetHeight });
        return;
      }
      track(current);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId === session.current?.pointerId) {
        finish(event.type === 'pointerup');
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && session.current?.lifted) {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      }
    };
    const onScroll = () => {
      if (session.current?.lifted) {
        track(session.current);
      }
    };
    const cancel = () => finish(false);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('blur', cancel);
      stop();
    };
    // The handlers read refs, so one set of listeners serves every render.
  }, []);

  // Leaving Edit layout lets go of a block that is being dragged.
  useEffect(() => {
    if (!editing && session.current) {
      stop();
    }
    if (!editing && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setAddShown(false);
    }
  }, [editing]);

  // Slides each block from where it was to where the new layout puts it.
  useLayoutEffect(() => {
    if (!grid.current) {
      return;
    }
    const width = grid.current.offsetWidth;
    const before = width === measured.current ? placed.current : new Map<string, Box>();
    measured.current = width;
    const after = new Map<string, Box>();
    const moved: HTMLElement[] = [];
    for (const cell of grid.current.querySelectorAll<HTMLElement>('[data-block]')) {
      const id = cell.dataset.block!;
      if (cell.hasAttribute('data-lifted')) {
        if (session.current) {
          placeLifted(session.current);
        }
        continue;
      }
      const box = boxOf(cell);
      after.set(id, box);
      const was = before.get(id);
      if (was && (was.left !== box.left || was.top !== box.top)) {
        cell.style.transition = 'none';
        cell.style.transform = `translate(${was.left - box.left}px, ${was.top - box.top}px)`;
        moved.push(cell);
      }
    }
    placed.current = after;
    if (moved.length > 0) {
      // Read once, so the browser takes the start of the slide before it is told the end.
      void grid.current.offsetWidth;
      for (const cell of moved) {
        cell.style.transition = '';
        cell.style.transform = '';
      }
    }
    if (follow.current) {
      cellOf(follow.current)?.scrollIntoView({ block: 'nearest' });
      follow.current = undefined;
    }
  });

  /** The place among the other blocks that an arrow key asks for. */
  const placeFor = (key: string, index: number): number | undefined => {
    const cells = blocks.map(block => cellOf(block.id));
    const here = cells[index];
    if (!here || !grid.current) {
      return undefined;
    }
    const rtl = getComputedStyle(grid.current).direction === 'rtl';
    if (key === 'Home') {
      return 0;
    }
    if (key === 'End') {
      return blocks.length - 1;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      return index + ((key === 'ArrowRight') !== rtl ? 1 : -1);
    }
    // Up and down go to the nearest block in the next row that way: before it going up, after it
    // going down, so the block always moves.
    const up = key === 'ArrowUp';
    const mine = boxOf(here);
    const center = mine.left + mine.width / 2;
    let best: { index: number; row: number; off: number } | undefined;
    for (const [other, cell] of cells.entries()) {
      if (!cell || other === index) {
        continue;
      }
      const box = boxOf(cell);
      if (up ? box.top >= mine.top : box.top <= mine.top) {
        continue;
      }
      const row = Math.abs(box.top - mine.top);
      const off = Math.abs(box.left + box.width / 2 - center);
      if (!best || row < best.row || (row === best.row && off < best.off)) {
        best = { index: other, row, off };
      }
    }
    return best?.index;
  };

  const gripFor = (block: DashboardBlock, index: number): CornerGripProps | undefined =>
    onMove
      ? {
          label: labels.move(block.name),
          hintId,
          onPointerDown: event => {
            // The main button of a mouse, a finger or a pen. Control-click on a Mac opens a menu.
            if (event.button !== 0 || event.ctrlKey || !event.isPrimary || session.current) {
              return;
            }
            const cell = event.currentTarget.closest<HTMLElement>('[data-block]');
            if (!cell) {
              return;
            }
            const box = cell.getBoundingClientRect();
            session.current = {
              id: block.id,
              pointerId: event.pointerId,
              startX: event.clientX,
              startY: event.clientY,
              offsetX: event.clientX - box.left,
              offsetY: event.clientY - box.top,
              x: event.clientX,
              y: event.clientY,
              lifted: false,
            };
          },
          onKeyDown: event => {
            if (!moveKeys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) {
              return;
            }
            event.preventDefault();
            const to = placeFor(event.key, index);
            if (to === undefined) {
              return;
            }
            const place = Math.max(0, Math.min(to, blocks.length - 1));
            if (place !== index) {
              follow.current = block.id;
              onMove(block.id, place);
              setSaid(labels.moved(block.name, place + 1, blocks.length));
            }
          },
        }
      : undefined;

  // The blocks stay in their own order in the page, so the one being dragged keeps the pointer
  // and the focus. Only the slot moves among them.
  let others = 0;
  const cells = blocks.map((block, index) => {
    if (dragged && drag && block.id === dragged.id) {
      // In a Slotted like the rest, so lifting the block doesn't mount it again.
      return (
        <Slotted key={block.id}>
          <DashboardCell
            block={block}
            editing={editing}
            lifted={{ width: drag.width, height: drag.height }}
            grip={gripFor(block, index)}
          />
        </Slotted>
      );
    }
    const slot = dragged && drag && landing === others;
    others += 1;
    return (
      <Slotted key={block.id} slot={slot ? { size: dragged.size, height: drag.height } : undefined}>
        <DashboardCell block={block} editing={editing} grip={gripFor(block, index)} />
      </Slotted>
    );
  });

  return (
    <div className={styles.root} {...(drag ? { 'data-dragging': '' } : {})}>
      <div ref={grid} className={styles.grid}>
        {cells}
        {dragged && drag && landing >= others ? (
          <DropSlot size={dragged.size} height={drag.height} />
        ) : null}
        {add && addShown ? (
          <button
            ref={add.ref}
            type="button"
            className={styles.add}
            disabled={!editing}
            onClick={add.onClick}
            onTransitionEnd={event => {
              if (!editing && event.propertyName === 'opacity') {
                setAddShown(false);
              }
            }}
            {...(editing ? {} : { 'data-off': '' })}
          >
            <Icon name="plus" />
            {add.label}
          </button>
        ) : null}
      </div>
      <span id={hintId} hidden>
        {labels.moveHint}
      </span>
      <span className={styles.said} aria-live="polite">
        {said}
      </span>
    </div>
  );
}
