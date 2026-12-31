import { graphql } from '../__generated__';
import type {
  CreatePinInput,
  PinType,
  ShellPinsQuery,
  ShellPlacesQuery,
} from '../__generated__/graphql';
import type {
  NavigatorPin,
  NavigatorPinGroup,
  NavigatorPins,
} from '../../components/navigation/navigator/pins';
import { navigatorPinsLabels } from '../labels';
import { sidebars } from '../navigation';
import { nectar, useAnswer } from '../nectar';
import { pageId, pageOf, pinWords, scopeOf, type PinnedPage } from '../pins';
import type { SearchResult } from '../search';

/** What the signed-in person pinned in one organization. */
export const ShellPinsDocument = graphql(`
  query ShellPins($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      viewerPins {
        ungrouped {
          id
          type
          url
          label
          project {
            id
            slug
          }
          target {
            id
            slug
          }
        }
        groups {
          id
          name
          pins {
            id
            type
            url
            label
            project {
              id
              slug
            }
            target {
              id
              slug
            }
          }
        }
      }
    }
  }
`);

export const CreatePinDocument = graphql(`
  mutation CreatePin($input: CreatePinInput!) {
    createPin(input: $input) {
      ok {
        pin {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

export const DeletePinDocument = graphql(`
  mutation DeletePin($input: DeletePinInput!) {
    deletePin(input: $input) {
      error {
        message
      }
    }
  }
`);

export const MovePinDocument = graphql(`
  mutation MovePin($input: MovePinInput!) {
    movePin(input: $input) {
      error {
        message
      }
    }
  }
`);

export const CreatePinGroupDocument = graphql(`
  mutation CreatePinGroup($input: CreatePinGroupInput!) {
    createPinGroup(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdatePinGroupDocument = graphql(`
  mutation UpdatePinGroup($input: UpdatePinGroupInput!) {
    updatePinGroup(input: $input) {
      error {
        message
      }
    }
  }
`);

export const DeletePinGroupDocument = graphql(`
  mutation DeletePinGroup($input: DeletePinGroupInput!) {
    deletePinGroup(input: $input) {
      error {
        message
      }
    }
  }
`);

export const MovePinGroupDocument = graphql(`
  mutation MovePinGroup($input: MovePinGroupInput!) {
    movePinGroup(input: $input) {
      error {
        message
      }
    }
  }
`);

const slug = (label: string) => label.toLowerCase().replaceAll(' ', '-');

/** A page's address as the pin keeps it: the place, then the section and its page. */
const pageUrl = (organization: string, { project, target, location }: PinnedPage) =>
  `/${[organization, project, target, slug(location.section), location.page && slug(location.page)]
    .filter(Boolean)
    .join('/')}`;

const placeUrl = (organization: string, place: NonNullable<SearchResult['place']>) =>
  `/${[organization, place.project, place.target].filter(Boolean).join('/')}${
    place.graph && place.graph !== 'default' ? `?graph=${encodeURIComponent(place.graph)}` : ''
  }`;

/** The address ⌘K's result would be pinned under. */
const urlOf = (organization: string, item: SearchResult) =>
  item.location
    ? pageUrl(organization, { ...item.place, location: item.location })
    : placeUrl(organization, item.place ?? { project: '' });

const typeOf = (item: SearchResult): PinType =>
  item.location
    ? 'PAGE'
    : item.place?.graph && item.place.graph !== 'default'
      ? 'GRAPH'
      : item.place?.target
        ? 'TARGET'
        : 'PROJECT';

// A pin to something ⌘K does not list: an alert rule, a saved filter or a check.
const saved = {
  ALERT_RULE: {
    icon: 'bell-ringing',
    type: pinWords.kinds.ALERT_RULE,
    location: { section: 'Metric Alerts', page: 'Rules' },
  },
  SAVED_FILTER: {
    icon: 'chart-line-up',
    type: pinWords.kinds.SAVED_FILTER,
    location: { section: 'Insights', page: 'Overview' },
  },
  SCHEMA_CHECK: {
    icon: 'check-circle',
    type: pinWords.kinds.SCHEMA_CHECK,
    location: { section: 'Checks', page: 'Checks' },
  },
} as const;

type Pins = NonNullable<ShellPinsQuery['organizationBySlug']>['viewerPins'];
type Pin = Pins['ungrouped'][number];

const useShellPinsData = (organization: string) =>
  useAnswer(ShellPinsDocument, { organizationSlug: organization });

function pageResult(organization: string, id: string): SearchResult | undefined {
  const page = pageOf(id);
  if (!page) {
    return undefined;
  }
  const { items, footerItems } = sidebars[scopeOf(page)];
  const { section, page: name } = page.location;
  return {
    id,
    icon: [...items, ...footerItems].find(item => item.label === section)?.icon ?? 'push-pin',
    title: pinWords.title(section, name),
    subtitle: [page.project, page.target].filter(Boolean).join(' / ') || organization,
    type: pinWords.page,
    place: page.project === undefined ? undefined : { project: page.project, target: page.target },
    location: page.location,
  };
}

// The page a PAGE pin's address names, when the sidebar of its place has it.
function pageAt(organization: string, pin: Pin): PinnedPage | undefined {
  const place = { project: pin.project?.slug, target: pin.target?.slug };
  const base = `/${[organization, place.project, place.target].filter(Boolean).join('/')}/`;
  if (!pin.url.startsWith(base)) {
    return undefined;
  }
  const [section, page] = pin.url.slice(base.length).split('/');
  const { items, footerItems } = sidebars[scopeOf(place)];
  const entry = [...items, ...footerItems].find(item => slug(item.label) === section);
  const under = entry?.pages?.find(one => slug(one.label) === page);
  return entry && (page === undefined || under)
    ? { ...place, location: { section: entry.label, page: under?.label } }
    : undefined;
}

type Handlers = Pick<NavigatorPins, 'onOpen' | 'onCopyLink'>;

/**
 * The signed-in person's pins in an organization, from nectar, with everything the Navigator, ⌘K
 * and the Pin button do to them sent as a mutation. A pin is known in the shell by the id of what
 * it points at: ⌘K's id for a place or a page it lists, a page's own id otherwise.
 */
export function useShellPins(
  organization: string,
  places: ShellPlacesQuery | undefined,
  listed: readonly SearchResult[],
) {
  const data = useShellPinsData(organization)?.organizationBySlug?.viewerPins;
  const reference = { bySelector: { organizationSlug: organization } };
  const byUrl = new Map(listed.map(item => [urlOf(organization, item), item]));

  // What each pin is in the shell: something ⌘K lists, a page, or a saved thing of its own.
  const shown = new Map<string, { pin: Pin; item: SearchResult }>();
  const idOf = (pin: Pin): string => {
    const known = byUrl.get(pin.url);
    const page = pin.type === 'PAGE' ? pageAt(organization, pin) : undefined;
    const place =
      pin.project == null ? undefined : { project: pin.project.slug, target: pin.target?.slug };
    const kind = pin.type in saved ? saved[pin.type as keyof typeof saved] : undefined;
    const item: SearchResult = known ??
      (page && pageResult(organization, pageId(page))) ?? {
        id: `pin:${pin.url}`,
        icon: kind?.icon ?? 'push-pin',
        title: pin.label,
        subtitle: [pin.project?.slug, pin.target?.slug].filter(Boolean).join(' / ') || organization,
        type: kind?.type ?? pinWords.page,
        place,
        location: kind?.location,
      };
    shown.set(item.id, { pin, item });
    return item.id;
  };
  const layout = {
    ungrouped: (data?.ungrouped ?? []).map(idOf),
    groups: (data?.groups ?? []).map(group => ({
      id: group.id,
      name: group.name,
      pins: group.pins.map(idOf),
    })),
  };
  const ids = [...layout.ungrouped, ...layout.groups.flatMap(group => group.pins)];
  const listedIds = new Set(listed.map(item => item.id));

  const projectOf = (slugged: string | undefined) =>
    places?.organizationBySlug?.projects.edges.find(edge => edge.node.slug === slugged)?.node;
  const inputFor = (id: string): CreatePinInput | undefined => {
    const item = listed.find(one => one.id === id) ?? pageResult(organization, id);
    if (!item) {
      return undefined;
    }
    const project = projectOf(item.place?.project);
    const target = project?.targets.edges.find(edge => edge.node.slug === item.place?.target)?.node;
    return {
      organization: reference,
      type: typeOf(item),
      url: urlOf(organization, item),
      label: String(item.title),
      projectId: project?.id,
      targetId: target?.id,
    };
  };
  const pinIdOf = (id: string) => shown.get(id)?.pin.id;
  /** Pins the thing when it is not pinned yet, and gives the pin's id either way. */
  const pinned = (id: string): string | undefined => {
    const input = pinIdOf(id) ? undefined : inputFor(id);
    return (
      pinIdOf(id) ??
      (input && nectar.mutate(CreatePinDocument, { input }).data?.createPin.ok?.pin?.id) ??
      undefined
    );
  };
  const setPinned = (id: string, next: boolean) => {
    const pinId = pinIdOf(id);
    if (next) {
      pinned(id);
    } else if (pinId) {
      nectar.mutate(DeletePinDocument, { input: { organization: reference, pinId } });
    }
  };
  const resolve = (pins: readonly string[]): NavigatorPin[] =>
    pins.flatMap(id => {
      const item = shown.get(id)?.item;
      return item
        ? [
            {
              id,
              href: `#/${organization}/${encodeURIComponent(id)}`,
              icon: item.icon ?? 'push-pin',
              title: String(item.title),
              subtitle: item.subtitle === undefined ? undefined : String(item.subtitle),
              type: item.type === undefined ? undefined : String(item.type),
              project: item.place?.project,
              target: item.place?.target,
            },
          ]
        : [];
    });

  return {
    ids,
    /** The pins ⌘K's own list doesn't hold: pages, and saved things. */
    pages: ids.flatMap(id => (listedIds.has(id) ? [] : (shown.get(id)?.item ?? []))),
    setPinned,
    groups: layout.groups.map(group => ({
      id: group.id,
      name: group.name,
      count: group.pins.length,
    })),
    groupOf: (id: string) => layout.groups.find(group => group.pins.includes(id))?.id,
    move: (id: string, to: string | undefined) => {
      const pinId = pinned(id);
      if (pinId) {
        nectar.mutate(MovePinDocument, { input: { organization: reference, pinId, groupId: to } });
      }
    },
    createGroupWith: (name: string, id: string) => {
      const pinId = pinned(id);
      nectar.mutate(CreatePinGroupDocument, { input: { organization: reference, name, pinId } });
    },
    navigator: (handlers: Handlers): NavigatorPins => ({
      ...handlers,
      labels: navigatorPinsLabels,
      ungrouped: resolve(layout.ungrouped),
      groups: layout.groups.map(group => ({ ...group, pins: resolve(group.pins) })),
      keys: ['⌘', 'P'],
      onUnpin: pin => setPinned(pin.id, false),
      onCreateGroup: name =>
        nectar.mutate(CreatePinGroupDocument, { input: { organization: reference, name } }),
      onRenameGroup: (group: NavigatorPinGroup, name) =>
        nectar.mutate(UpdatePinGroupDocument, {
          input: { organization: reference, groupId: group.id, name },
        }),
      onDeleteGroup: group =>
        nectar.mutate(DeletePinGroupDocument, {
          input: { organization: reference, groupId: group.id },
        }),
      onMovePin: (pin, to) => {
        const pinId = pinIdOf(pin.id);
        if (pinId) {
          nectar.mutate(MovePinDocument, {
            input: { organization: reference, pinId, groupId: to.group, index: to.index },
          });
        }
      },
      onMoveGroup: (group, index) =>
        nectar.mutate(MovePinGroupDocument, {
          input: { organization: reference, groupId: group.id, index },
        }),
    }),
  };
}
