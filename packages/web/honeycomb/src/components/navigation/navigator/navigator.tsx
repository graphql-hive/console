import {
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
  type RefObject,
} from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { space } from '@graphql-hive/design-tokens';
import { useShortcut } from '../../../hooks/use-shortcut';
import {
  ItemEnd,
  MenuDivider,
  MenuSectionHead,
  rowAttributes,
  RowContent,
  type MenuItemAction,
  type RowProps,
} from '../../floating/menu/menu';
import { MenuEmptyState, MenuFooter } from '../../floating/menu/menu-panel';
import { Icon } from '../../foundations/icon/icon';
import { Scroller } from '../../layouts/scroll-area/scroll-area';
import { Avatar } from '../../patterns/avatar/avatar';
import { Count } from '../../primitives/count/count';
import { KeyCombo } from '../../primitives/kbd/kbd';
import { Link, type LinkProps } from '../../primitives/link/link';
import { isPlainClick, rowElement, type RowLink } from '../../primitives/link/row-link';
import { SearchField } from '../../primitives/search-field/search-field';
import { countPins, PinsView, type NavigatorPins } from './pins';
import { floatingStyles } from '../../floating/floating/floating.css';
import { navigatorStyles } from './navigator.css';

export type NavigatorGraph = RowLink & {
  name: string;
  /** A contract is set in one level, under the graph it is cut from. */
  contract?: boolean;
  /** A quiet word at the row's end, such as when it was last published. */
  note?: string;
};

export type NavigatorTarget = RowLink & {
  name: string;
  /** A quiet word at the row's end, such as when it was last published. */
  note?: string;
  graphs: readonly NavigatorGraph[];
};

export type NavigatorProject = RowLink & {
  name: string;
  /** A dot before the note, for a project that needs attention. */
  status?: RowProps['status'];
  /** A quiet word at the row's end, such as "1 check failing". */
  note?: string;
  targets: readonly NavigatorTarget[];
};

export type NavigatorOrganization = {
  name: string;
  /** The plan, shown as a tag. */
  plan?: string;
  /** The person's role in it. */
  role?: string;
};

export type NavigatorView = 'places' | 'orgs' | 'pins';

/** A project, one of its targets, or one graph of that target. */
export type NavigatorPlace = { project: string; target?: string; graph?: string };

type ColumnLabels = {
  /** The column's head, such as "Projects". */
  title: string;
  /** The tip of the docs icon at the column's head, such as "What's a project?". */
  docs: string;
  /** The empty column. */
  empty: { title: string; body: string };
};

export type NavigatorLabels = {
  /** Names the panel for assistive technology, such as "Navigator". */
  navigator: string;
  /** Names the organization button, such as "Organization: acme. Switch organization". */
  organizationButton: (name: string) => string;
  /** Names a row's house action, such as "storefront-api overview". */
  overview: (name: string) => string;
  /** Names a row's pin action, such as "Pin storefront-api". */
  pin: (name: string) => string;
  projects: ColumnLabels & { create: string; all: string };
  /** `list` names the list for assistive technology, such as "Targets of storefront-api". */
  targets: ColumnLabels & { list: (project: string) => string };
  graphs: ColumnLabels & { list: (target: string) => string };
  /** The bar at the foot that opens the Pinned view. */
  pinned: string;
  /** The key hints in the footers. */
  hints: {
    move: string;
    column: string;
    open: string;
    close: string;
    switch: string;
    back: string;
    unpin: string;
    searchEverything: string;
  };
  organizations: {
    /** The filter field's name and placeholder. */
    find: string;
    clear: string;
    /** Names the list for assistive technology. */
    list: string;
    noMatch: (query: string) => string;
    create: string;
  };
};

export type NavigatorProps = {
  labels: NavigatorLabels;
  /** The element that opens the panel, a ContextButton. It must take a ref and spread its props. */
  trigger: ReactElement<Record<string, unknown>>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The gap between the trigger and the panel, in px. In the Header pass `headerOffset.md`. */
  sideOffset?: number;
  /** The view the panel opens on. `pins` needs `pins`. */
  defaultView?: NavigatorView;
  /** The name of the organization the person is in. */
  organization: string;
  organizations: readonly NavigatorOrganization[];
  onOrganizationChange: (name: string) => void;
  /** Leave it out for a person who can't create organizations. */
  onCreateOrganization?: () => void;
  /** The projects of the organization, each with its targets and their graphs. */
  projects: readonly NavigatorProject[];
  /** Where the person is. Leave it out on an organization page. */
  current?: Partial<NavigatorPlace>;
  /** A project, target or graph was opened. The panel closes. Keep the page the person is on. */
  onOpen: (place: NavigatorPlace) => void;
  /** The house icon of a project or target was clicked. The panel closes. Go to its Overview. */
  onOpenOverview: (place: NavigatorPlace) => void;
  /** Adds the pin action to rows. */
  onPin?: (place: NavigatorPlace) => void;
  /** Adds the button to the empty Projects column. */
  onCreateProject?: () => void;
  /** The link at the foot of the Projects column, to the organization's Projects page. */
  allProjects?: Pick<LinkProps, 'href' | 'render' | 'onClick'>;
  /** Docs pages for the icon at each column's head. */
  docs?: { project?: string; target?: string; graph?: string };
  /** The person's pins. Adds the Pinned bar at the foot of places and the Pinned view behind it. */
  pins?: NavigatorPins;
  /** The keys that open search, shown as a hint at the end of the footer. */
  searchKeys?: readonly string[];
  /** The person started typing in places. The panel closes; open search with the text. */
  onType?: (text: string) => void;
};

/**
 * The panel the ContextButton opens: the organization's projects, a project's targets and a
 * target's graphs side by side, and the organization switcher behind the name at the top.
 */
export function Navigator({
  trigger,
  open,
  defaultOpen = false,
  onOpenChange,
  sideOffset = space[1.5],
  defaultView = 'places',
  ...content
}: NavigatorProps): ReactElement {
  const [inner, setInner] = useState(defaultOpen);
  const initialFocus = useRef<HTMLElement | null>(null);
  const setOpen = (next: boolean) => {
    setInner(next);
    onOpenChange?.(next);
  };

  return (
    <BasePopover.Root open={open ?? inner} onOpenChange={next => setOpen(next)}>
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner
          side="bottom"
          align="start"
          sideOffset={sideOffset}
          className={floatingStyles.positioner}
        >
          <BasePopover.Popup
            aria-label={content.labels.navigator}
            initialFocus={initialFocus}
            className={floatingStyles.floating({ kind: 'panel' })}
          >
            <Panel
              {...content}
              defaultView={defaultView}
              initialFocus={initialFocus}
              close={() => setOpen(false)}
            />
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

type Content = Omit<
  NavigatorProps,
  'trigger' | 'open' | 'defaultOpen' | 'onOpenChange' | 'sideOffset' | 'defaultView'
>;

type PanelProps = Content & {
  defaultView: NavigatorView;
  initialFocus: MutableRefObject<HTMLElement | null>;
  close: () => void;
};

function Panel({ defaultView, initialFocus, close, ...content }: PanelProps): ReactElement {
  const [view, setView] = useState<NavigatorView>(
    defaultView === 'pins' && !content.pins ? 'places' : defaultView,
  );
  // The view the person came back from, so focus returns to the button that opened it.
  const [returned, setReturned] = useState<'orgs' | 'pins'>();
  const [keyboard, setKeyboard] = useState(false);
  const [height, setHeight] = useState<number>();
  const measured = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = measured.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const backFrom = (from: 'orgs' | 'pins') => () => {
    setReturned(from);
    setView('places');
  };

  return (
    <div
      className={navigatorStyles.panel[view]}
      style={{ height }}
      onKeyDownCapture={() => setKeyboard(true)}
      onPointerMove={() => setKeyboard(false)}
      {...(keyboard ? { 'data-keyboard': '' } : {})}
    >
      <div ref={measured} className={navigatorStyles.view[view]}>
        {view === 'places' ? (
          <Places
            {...content}
            initialFocus={initialFocus}
            returned={returned}
            close={close}
            onOrganizations={() => setView('orgs')}
            onPins={() => setView('pins')}
          />
        ) : view === 'pins' && content.pins ? (
          <PinsView
            hints={content.labels.hints}
            pins={content.pins}
            organization={content.organization}
            searchKeys={content.searchKeys}
            initialFocus={initialFocus}
            close={close}
            onBack={backFrom('pins')}
          />
        ) : (
          <Organizations
            {...content}
            initialFocus={initialFocus}
            close={close}
            onBack={backFrom('orgs')}
          />
        )}
      </div>
    </div>
  );
}

type OrganizationButtonProps = {
  label: string;
  name: string;
  expanded: boolean;
  buttonRef?: RefObject<HTMLButtonElement>;
  onClick: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

function OrganizationButton({
  label,
  name,
  expanded,
  buttonRef,
  onClick,
  onKeyDown,
}: OrganizationButtonProps): ReactElement {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={navigatorStyles.organization}
      aria-expanded={expanded}
      aria-label={label}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      <Avatar name={name} shape="square" size="sm" />
      <span className={navigatorStyles.organizationName}>{name}</span>
      <span className={navigatorStyles.caret}>
        <Icon name="caret-down" />
      </span>
    </button>
  );
}

type PlaceRowProps = RowProps &
  RowLink & {
    index: number;
    current: boolean;
    /** The row whose children the next column lists. */
    shown: boolean;
    tabbable: boolean;
    highlighted: boolean;
    actions?: readonly [MenuItemAction] | readonly [MenuItemAction, MenuItemAction];
    rowRef?: MutableRefObject<HTMLElement | null>;
    onHighlight: (on: boolean) => void;
    onChoose: () => void;
  };

function PlaceRow({
  index,
  current,
  shown,
  tabbable,
  highlighted,
  actions,
  rowRef,
  onHighlight,
  onChoose,
  href,
  render,
  ...row
}: PlaceRowProps): ReactElement {
  return rowElement(
    { href, render },
    undefined,
    {
      ref: rowRef,
      role: 'menuitem',
      tabIndex: tabbable ? 0 : -1,
      'data-index': index,
      ...rowAttributes(row),
      ...(highlighted ? { 'data-highlighted': '' } : {}),
      ...(shown ? { 'data-popup-open': '' } : {}),
      ...(current ? { 'aria-current': 'true' as const } : {}),
      onFocus: () => onHighlight(true),
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          onHighlight(false);
        }
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (!highlighted) {
          event.currentTarget.focus({ preventScroll: true });
          onHighlight(true);
        }
      },
      onPointerLeave: () => onHighlight(false),
      // A plain click moves through the panel. The link is for opening the place somewhere else.
      onClick: (event: MouseEvent<HTMLElement>) => {
        if (isPlainClick(event)) {
          event.preventDefault();
          onChoose();
        }
      },
    },
    <RowContent {...row} end={<ItemEnd actions={actions} />} />,
  );
}

type PlacesProps = Content & {
  initialFocus: MutableRefObject<HTMLElement | null>;
  returned: 'orgs' | 'pins' | undefined;
  close: () => void;
  onOrganizations: () => void;
  onPins: () => void;
};

function Places({
  labels,
  organization,
  projects,
  current,
  onOpen,
  onOpenOverview,
  onPin,
  onCreateProject,
  allProjects,
  docs,
  pins,
  searchKeys,
  onType,
  initialFocus,
  returned,
  close,
  onOrganizations,
  onPins,
}: PlacesProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const organizationButton = useRef<HTMLButtonElement>(null);
  const [projectName, setProjectName] = useState(current?.project);
  const [targetName, setTargetName] = useState<string>();
  const [highlight, setHighlight] = useState<{ column: number; index: number }>();

  const pinnedBar = useRef<HTMLButtonElement>(null);

  useShortcut(pins?.keys, onPins);

  useLayoutEffect(() => {
    if (returned === 'orgs') {
      organizationButton.current?.focus();
    } else if (returned === 'pins') {
      pinnedBar.current?.focus();
    }
  }, [returned]);

  // A long list opens with the row for where the person is in view.
  useLayoutEffect(() => {
    for (const row of root.current?.querySelectorAll('[aria-current]') ?? []) {
      row.scrollIntoView({ block: 'nearest' });
    }
  }, []);

  const projectIndex = Math.max(
    0,
    projects.findIndex(project => project.name === projectName),
  );
  const project = projects[projectIndex];
  const inCurrentProject = project !== undefined && project.name === current?.project;
  const targets = project?.targets ?? [];
  const wantedTarget = targetName ?? (inCurrentProject ? current?.target : undefined);
  const targetIndex = Math.max(
    0,
    targets.findIndex(target => target.name === wantedTarget),
  );
  const target = targets[targetIndex];
  const inCurrentTarget =
    inCurrentProject && target !== undefined && target.name === current?.target;
  const graphs = target?.graphs ?? [];
  const currentGraph = inCurrentTarget ? (current?.graph ?? graphs[0]?.name) : undefined;
  const graphIndex = Math.max(
    0,
    graphs.findIndex(graph => graph.name === currentGraph),
  );

  const counts = [projects.length, targets.length, graphs.length];
  const anchors = [projectIndex, targetIndex, graphIndex];
  // Focus starts on the row for where the person is: the target, or the project above it.
  const startColumn = current?.target && inCurrentTarget ? 1 : 0;

  const placeAt = (column: number, index: number): NavigatorPlace | undefined => {
    if (column === 0) {
      const at = projects[index];
      return at && { project: at.name };
    }
    if (!project) {
      return undefined;
    }
    if (column === 1) {
      const at = targets[index];
      return at && { project: project.name, target: at.name };
    }
    const at = graphs[index];
    return at && target && { project: project.name, target: target.name, graph: at.name };
  };

  const openAt = (column: number, index: number) => {
    const place = placeAt(column, index);
    if (place) {
      onOpen(place);
      close();
    }
  };

  const show = (column: number, index: number) => {
    if (column === 0) {
      setProjectName(projects[index]?.name);
      setTargetName(undefined);
    } else if (column === 1) {
      setTargetName(targets[index]?.name);
    }
  };

  const focusRow = (column: number, index: number) =>
    root.current
      ?.querySelector<HTMLElement>(`[data-column="${column}"] [data-index="${index}"]`)
      ?.focus();

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const typed = event.key.length === 1 && event.key !== ' ';
    if (onType && typed && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      onType(event.key);
      close();
      return;
    }
    const row = event.target as HTMLElement;
    const columnElement = row.closest<HTMLElement>('[data-column]');
    if (row.dataset.index === undefined || !columnElement) {
      return;
    }
    const column = Number(columnElement.dataset.column);
    const index = Number(row.dataset.index);
    const last = (counts[column] ?? 1) - 1;
    const move = (to: number) => {
      show(column, to);
      focusRow(column, to);
    };

    if (event.key === 'ArrowDown') {
      move(Math.min(index + 1, last));
    } else if (event.key === 'ArrowUp') {
      if (index === 0 && column === 0) {
        organizationButton.current?.focus();
      } else {
        move(Math.max(index - 1, 0));
      }
    } else if (event.key === 'Home') {
      move(0);
    } else if (event.key === 'End') {
      move(last);
    } else if (event.key === 'ArrowRight') {
      if (column < 2 && (counts[column + 1] ?? 0) > 0) {
        focusRow(column + 1, anchors[column + 1] ?? 0);
      }
    } else if (event.key === 'ArrowLeft') {
      if (column > 0) {
        focusRow(column - 1, anchors[column - 1] ?? 0);
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      openAt(column, index);
    } else {
      return;
    }
    event.preventDefault();
  };

  const rowProps = (column: number, index: number, name: string) => {
    const place = placeAt(column, index);
    const actions: MenuItemAction[] = [];
    if (column < 2) {
      actions.push({
        icon: 'house',
        label: labels.overview(name),
        onClick: () => {
          if (place) {
            onOpenOverview(place);
            close();
          }
        },
      });
    }
    if (onPin && place) {
      actions.push({ icon: 'push-pin', label: labels.pin(name), onClick: () => onPin(place) });
    }
    return {
      index,
      tabbable: anchors[column] === index,
      highlighted: highlight?.column === column && highlight.index === index,
      actions: actions.length > 0 ? (actions as unknown as PlaceRowProps['actions']) : undefined,
      rowRef: column === startColumn && anchors[column] === index ? initialFocus : undefined,
      onHighlight: (on: boolean) =>
        setHighlight(now => {
          if (on) {
            return { column, index };
          }
          return now?.column === column && now.index === index ? undefined : now;
        }),
      // The last column opens; the others show what is inside the row.
      onChoose: () => (column === 2 ? openAt(column, index) : show(column, index)),
    };
  };

  const docsAction = (label: string, href: string | undefined) =>
    href === undefined ? undefined : { icon: 'docs' as const, label, href };

  return (
    <div ref={root} onKeyDown={onKeyDown}>
      <div className={navigatorStyles.columns}>
        <div className={navigatorStyles.projectsColumn}>
          <OrganizationButton
            label={labels.organizationButton(organization)}
            name={organization}
            expanded={false}
            buttonRef={organizationButton}
            onClick={onOrganizations}
            onKeyDown={event => {
              if (event.key === 'ArrowDown' && projects.length > 0) {
                event.preventDefault();
                focusRow(0, projectIndex);
              }
            }}
          />
          <div className={navigatorStyles.column.projects} data-column={0}>
            <MenuSectionHead rule action={docsAction(labels.projects.docs, docs?.project)}>
              {labels.projects.title}
            </MenuSectionHead>
            {projects.length === 0 ? (
              <MenuEmptyState
                icon="cube"
                title={labels.projects.empty.title}
                action={
                  onCreateProject
                    ? {
                        label: labels.projects.create,
                        onClick: () => {
                          onCreateProject();
                          close();
                        },
                      }
                    : undefined
                }
              >
                {labels.projects.empty.body}
              </MenuEmptyState>
            ) : (
              <Scroller className={navigatorStyles.listScroll} focusable={false}>
                <div
                  className={navigatorStyles.list}
                  role="menu"
                  aria-label={labels.projects.title}
                >
                  {projects.map((item, index) => (
                    <PlaceRow
                      key={item.name}
                      href={item.href}
                      render={item.render}
                      {...rowProps(0, index, item.name)}
                      current={item.name === current?.project}
                      shown={index === projectIndex}
                      status={item.status}
                      type={item.note}
                    >
                      {item.name}
                    </PlaceRow>
                  ))}
                </div>
              </Scroller>
            )}
          </div>
          {allProjects && projects.length > 0 ? (
            <div className={navigatorStyles.foot}>
              <div className={navigatorStyles.footLink}>
                <Link
                  kind="internal"
                  {...allProjects}
                  onClick={event => {
                    allProjects.onClick?.(event);
                    close();
                  }}
                >
                  {labels.projects.all}
                </Link>
              </div>
            </div>
          ) : null}
        </div>
        <div className={navigatorStyles.column.targets} data-column={1}>
          <MenuSectionHead rule action={docsAction(labels.targets.docs, docs?.target)}>
            {labels.targets.title}
          </MenuSectionHead>
          {targets.length === 0 ? (
            <MenuEmptyState icon="target" title={labels.targets.empty.title} dimmed>
              {labels.targets.empty.body}
            </MenuEmptyState>
          ) : (
            <Scroller className={navigatorStyles.listScroll} focusable={false}>
              <div
                className={navigatorStyles.list}
                role="menu"
                aria-label={labels.targets.list(project?.name ?? '')}
              >
                {targets.map((item, index) => (
                  <PlaceRow
                    key={item.name}
                    href={item.href}
                    render={item.render}
                    {...rowProps(1, index, item.name)}
                    current={inCurrentProject && item.name === current?.target}
                    shown={index === targetIndex}
                    type={item.note}
                  >
                    {item.name}
                  </PlaceRow>
                ))}
              </div>
            </Scroller>
          )}
        </div>
        <div className={navigatorStyles.column.graphs} data-column={2}>
          <MenuSectionHead rule action={docsAction(labels.graphs.docs, docs?.graph)}>
            {labels.graphs.title}
          </MenuSectionHead>
          {graphs.length === 0 ? (
            <MenuEmptyState icon="graph" title={labels.graphs.empty.title} dimmed>
              {labels.graphs.empty.body}
            </MenuEmptyState>
          ) : (
            <Scroller className={navigatorStyles.listScroll} focusable={false}>
              <div
                className={navigatorStyles.list}
                role="menu"
                aria-label={labels.graphs.list(target?.name ?? '')}
              >
                {graphs.map((item, index) => (
                  <PlaceRow
                    key={item.name}
                    href={item.href}
                    render={item.render}
                    {...rowProps(2, index, item.name)}
                    current={item.name === currentGraph}
                    shown={false}
                    indent={item.contract}
                    type={item.note}
                  >
                    {item.name}
                  </PlaceRow>
                ))}
              </div>
            </Scroller>
          )}
        </div>
      </div>
      {pins ? (
        <button ref={pinnedBar} type="button" className={navigatorStyles.pinned} onClick={onPins}>
          <span className={navigatorStyles.pinnedIcon}>
            <Icon name="push-pin" />
          </span>
          {labels.pinned}
          <Count>{countPins(pins)}</Count>
          <span className={navigatorStyles.spacer} />
          {pins.keys ? <KeyCombo keys={pins.keys} /> : null}
          <span className={navigatorStyles.pinnedArrow}>
            <Icon name="arrow-right" />
          </span>
        </button>
      ) : null}
      <MenuFooter
        hints={[
          { keys: ['↑', '↓'], label: labels.hints.move },
          { keys: ['←', '→'], label: labels.hints.column },
          { keys: ['↵'], label: labels.hints.open },
          { keys: ['esc'], label: labels.hints.close },
        ]}
        endHint={
          searchKeys ? { keys: searchKeys, label: labels.hints.searchEverything } : undefined
        }
      />
    </div>
  );
}

type OrganizationsProps = Content & {
  initialFocus: MutableRefObject<HTMLElement | null>;
  close: () => void;
  onBack: () => void;
};

function Organizations({
  labels,
  organization,
  organizations,
  onOrganizationChange,
  onCreateOrganization,
  initialFocus,
  close,
  onBack,
}: OrganizationsProps): ReactElement {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const matches = organizations.filter(item =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  // The rows the arrow keys move through: the matches, then Create organization.
  const count = matches.length + (onCreateOrganization ? 1 : 0);
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      organizations.findIndex(item => item.name === organization),
    ),
  );
  const active = Math.min(index, count - 1);

  useLayoutEffect(() => {
    initialFocus.current = input.current;
    input.current?.focus();
  }, [initialFocus]);

  const choose = (at: number) => {
    const match = matches[at];
    if (match) {
      onOrganizationChange(match.name);
      onBack();
    } else if (onCreateOrganization && at === matches.length) {
      onCreateOrganization();
      close();
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onBack();
    } else if (event.target !== input.current) {
      return;
    } else if (event.key === 'ArrowDown') {
      setIndex(Math.min(active + 1, count - 1));
    } else if (event.key === 'ArrowUp') {
      setIndex(Math.max(active - 1, 0));
    } else if (event.key === 'Enter') {
      choose(active);
    } else {
      return;
    }
    event.preventDefault();
  };

  const optionProps = (at: number) => ({
    id: `${id}-${at}`,
    role: 'option' as const,
    'aria-selected': at === active,
    ...(at === active ? { 'data-highlighted': '' } : {}),
    onPointerMove: () => setIndex(at),
    onClick: () => choose(at),
  });

  return (
    <div onKeyDown={onKeyDown}>
      <OrganizationButton
        label={labels.organizationButton(organization)}
        name={organization}
        expanded
        onClick={onBack}
      />
      <SearchField
        ref={input}
        variant="bar"
        role="combobox"
        aria-expanded
        aria-controls={`${id}-list`}
        aria-activedescendant={count > 0 ? `${id}-${active}` : undefined}
        label={labels.organizations.find}
        clearLabel={labels.organizations.clear}
        placeholder={labels.organizations.find}
        value={query}
        onValueChange={next => {
          setQuery(next);
          setIndex(0);
        }}
      />
      <Scroller className={navigatorStyles.organizationsScroll} focusable={false}>
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label={labels.organizations.list}
          className={navigatorStyles.organizations}
        >
          {matches.map((item, at) => (
            <div
              key={item.name}
              {...rowAttributes({})}
              {...optionProps(at)}
              {...(item.name === organization ? { 'aria-current': true } : {})}
            >
              <RowContent
                start={<Avatar name={item.name} shape="square" size="xs" />}
                badge={item.plan}
                type={item.role}
                end={<ItemEnd selected={item.name === organization} />}
              >
                {item.name}
              </RowContent>
            </div>
          ))}
          {matches.length === 0 ? (
            <div className={navigatorStyles.noMatch}>
              {labels.organizations.noMatch(query.trim())}
            </div>
          ) : null}
          {onCreateOrganization ? (
            <>
              <MenuDivider />
              <div {...rowAttributes({})} {...optionProps(matches.length)}>
                <RowContent icon="plus">{labels.organizations.create}</RowContent>
              </div>
            </>
          ) : null}
        </div>
      </Scroller>
      <MenuFooter
        hints={[
          { keys: ['↑', '↓'], label: labels.hints.move },
          { keys: ['↵'], label: labels.hints.switch },
          { keys: ['esc'], label: labels.hints.back },
        ]}
      />
    </div>
  );
}
