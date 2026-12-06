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
import { Avatar } from '../avatar/avatar';
import { Count } from '../count/count';
import { Icon } from '../icon/icon';
import { KeyCombo } from '../kbd/kbd';
import { Link, type LinkProps } from '../link/link';
import { isPlainClick, rowElement, type RowLink } from '../link/row-link';
import {
  ItemEnd,
  MenuDivider,
  MenuHeadAction,
  MenuSectionHead,
  rowAttributes,
  RowContent,
  type MenuItemAction,
  type RowProps,
} from '../menu/menu';
import { MenuEmptyState, MenuFooter } from '../menu/menu-panel';
import { SearchField } from '../search-field/search-field';
import { useShortcut } from '../shortcut/use-shortcut';
import { countPins, PinsView, type NavigatorPins } from './pins';
import * as floating from '../floating/floating.css';
import * as styles from './navigator.css';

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

export type NavigatorProps = {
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
          className={floating.positioner}
        >
          <BasePopover.Popup
            aria-label="Navigator"
            initialFocus={initialFocus}
            className={floating.floating({ kind: 'panel' })}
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
      className={styles.panel[view]}
      style={{ height }}
      onKeyDownCapture={() => setKeyboard(true)}
      onPointerMove={() => setKeyboard(false)}
      {...(keyboard ? { 'data-keyboard': '' } : {})}
    >
      <div ref={measured} className={styles.view[view]}>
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
  name: string;
  expanded: boolean;
  buttonRef?: RefObject<HTMLButtonElement>;
  onClick: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

function OrganizationButton({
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
      className={styles.organization}
      aria-expanded={expanded}
      aria-label={`Organization: ${name}. Switch organization`}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      <Avatar name={name} shape="square" size="sm" />
      <span className={styles.organizationName}>{name}</span>
      <span className={styles.caret}>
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
        label: `${name} overview`,
        onClick: () => {
          if (place) {
            onOpenOverview(place);
            close();
          }
        },
      });
    }
    if (onPin && place) {
      actions.push({ icon: 'push-pin', label: `Pin ${name}`, onClick: () => onPin(place) });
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
    href === undefined ? undefined : <MenuHeadAction icon="docs" label={label} href={href} />;

  return (
    <div ref={root} onKeyDown={onKeyDown}>
      <div className={styles.columns}>
        <div className={styles.projectsColumn}>
          <OrganizationButton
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
          <div className={styles.column.projects} data-column={0}>
            <MenuSectionHead rule action={docsAction('What’s a project?', docs?.project)}>
              Projects
            </MenuSectionHead>
            {projects.length === 0 ? (
              <MenuEmptyState
                icon="cube"
                title="No projects yet"
                action={
                  onCreateProject
                    ? {
                        label: 'Create project',
                        onClick: () => {
                          onCreateProject();
                          close();
                        },
                      }
                    : undefined
                }
              >
                A project is one GraphQL API. Create one to get targets for production, staging and
                development.
              </MenuEmptyState>
            ) : (
              <div className={styles.list} role="menu" aria-label="Projects">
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
            )}
          </div>
          {allProjects && projects.length > 0 ? (
            <div className={styles.foot}>
              <div className={styles.footLink}>
                <Link
                  kind="internal"
                  {...allProjects}
                  onClick={event => {
                    allProjects.onClick?.(event);
                    close();
                  }}
                >
                  All projects
                </Link>
              </div>
            </div>
          ) : null}
        </div>
        <div className={styles.column.targets} data-column={1}>
          <MenuSectionHead rule action={docsAction('What’s a target?', docs?.target)}>
            Targets
          </MenuSectionHead>
          {targets.length === 0 ? (
            <MenuEmptyState icon="target" title="Targets appear here" dimmed>
              Each project starts with production, staging and development.
            </MenuEmptyState>
          ) : (
            <div className={styles.list} role="menu" aria-label={`Targets of ${project?.name}`}>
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
          )}
        </div>
        <div className={styles.column.graphs} data-column={2}>
          <MenuSectionHead rule action={docsAction('What’s a graph?', docs?.graph)}>
            Graphs
          </MenuSectionHead>
          {graphs.length === 0 ? (
            <MenuEmptyState icon="graph" title="Graphs appear here" dimmed>
              A graph is the schema published to a target.
            </MenuEmptyState>
          ) : (
            <div className={styles.list} role="menu" aria-label={`Graphs of ${target?.name}`}>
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
          )}
        </div>
      </div>
      {pins ? (
        <button ref={pinnedBar} type="button" className={styles.pinned} onClick={onPins}>
          <span className={styles.pinnedIcon}>
            <Icon name="push-pin" />
          </span>
          Pinned
          <Count>{countPins(pins)}</Count>
          <span className={styles.spacer} />
          {pins.keys ? <KeyCombo keys={pins.keys} /> : null}
          <span className={styles.pinnedArrow}>
            <Icon name="arrow-right" />
          </span>
        </button>
      ) : null}
      <MenuFooter
        hints={[
          { keys: ['↑', '↓'], label: 'move' },
          { keys: ['←', '→'], label: 'column' },
          { keys: ['↵'], label: 'open' },
          { keys: ['esc'], label: 'close' },
        ]}
        endHint={searchKeys ? { keys: searchKeys, label: 'search everything' } : undefined}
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
      <OrganizationButton name={organization} expanded onClick={onBack} />
      <SearchField
        ref={input}
        variant="bar"
        role="combobox"
        aria-expanded
        aria-controls={`${id}-list`}
        aria-activedescendant={count > 0 ? `${id}-${active}` : undefined}
        label="Find an organization"
        placeholder="Find an organization"
        value={query}
        onValueChange={next => {
          setQuery(next);
          setIndex(0);
        }}
      />
      <div
        id={`${id}-list`}
        role="listbox"
        aria-label="Organizations"
        className={styles.organizations}
      >
        {matches.map((item, at) => (
          <div key={item.name} {...rowAttributes({})} {...optionProps(at)}>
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
          <div className={styles.noMatch}>No organization matches “{query.trim()}”.</div>
        ) : null}
        {onCreateOrganization ? (
          <>
            <MenuDivider />
            <div {...rowAttributes({})} {...optionProps(matches.length)}>
              <RowContent icon="plus">Create organization</RowContent>
            </div>
          </>
        ) : null}
      </div>
      <MenuFooter
        hints={[
          { keys: ['↑', '↓'], label: 'move' },
          { keys: ['↵'], label: 'switch' },
          { keys: ['esc'], label: 'back' },
        ]}
      />
    </div>
  );
}
