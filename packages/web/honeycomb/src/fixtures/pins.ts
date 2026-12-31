import { useState } from 'react';
import type {
  NavigatorPin,
  NavigatorPinGroup,
  NavigatorPins,
} from '../components/navigation/navigator/pins';
import { contexts } from './account';
import { navigatorPinsLabels } from './labels';
import { sidebars, type Scope } from './navigation';
import { everything, type SearchResult } from './search';
import type { Location } from './use-place';

/** What a pin is called by its kind, and a pinned page by its section. */
export const pinWords = {
  page: 'Page',
  kinds: { ALERT_RULE: 'Alert rule', SAVED_FILTER: 'Saved filter', SCHEMA_CHECK: 'Check' },
  title: (section: string, page: string | undefined) => (page ? `${section} · ${page}` : section),
};

export type PinnedPage = { project?: string; target?: string; location: Location };

export const scopeOf = (page: Pick<PinnedPage, 'project' | 'target'>): Scope =>
  page.target ? 'target' : page.project ? 'project' : 'organization';

/** The pin id of a page of a place, which is not something ⌘K's fixture list holds. */
export const pageId = ({ project, target, location }: PinnedPage): string =>
  `here:${JSON.stringify([project ?? null, target ?? null, location.section, location.page ?? null])}`;

export function pageOf(id: string): PinnedPage | undefined {
  if (!id.startsWith('here:')) {
    return undefined;
  }
  const [project, target, section, page] = JSON.parse(id.slice(5)) as (string | null)[];
  return {
    project: project ?? undefined,
    target: target ?? undefined,
    location: { section: section ?? '', page: page ?? undefined },
  };
}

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
    title: name ? `${section} · ${name}` : section,
    subtitle: [page.project, page.target].filter(Boolean).join(' / ') || organization,
    type: 'Page',
    place: page.project === undefined ? undefined : { project: page.project, target: page.target },
  };
}

type Layout = { ungrouped: string[]; groups: { id: string; name: string; pins: string[] }[] };

const nothing: Layout = { ungrouped: [], groups: [] };

/** What the signed-in person has pinned in the first organization, by id in `everything`. */
const starting: Layout = {
  ungrouped: ['storefront-api/production', 'storefront-api/production/public-api'],
  groups: [
    { id: 'on-call', name: 'On-call', pins: ['alert:p95', 'insights:ios'] },
    { id: 'schema-review', name: 'Schema review', pins: ['check:users', 'billing'] },
    { id: 'release-week', name: 'Release week', pins: ['inventory/staging'] },
    { id: 'ideas', name: 'Ideas', pins: [] },
  ],
};

const without = (layout: Layout, id: string): Layout => ({
  ungrouped: layout.ungrouped.filter(pin => pin !== id),
  groups: layout.groups.map(group => ({ ...group, pins: group.pins.filter(pin => pin !== id) })),
});

type Handlers = Pick<NavigatorPins, 'onOpen' | 'onCopyLink'>;

/** One person's pins, kept per organization, with everything the Navigator and ⌘K do to them. */
export function usePins(organization: string, empty = false) {
  const [layouts, setLayouts] = useState<Record<string, Layout>>(
    empty ? {} : { [contexts.organization.project]: starting },
  );
  const layout = layouts[organization] ?? nothing;
  const change = (next: (now: Layout) => Layout) =>
    setLayouts(now => ({ ...now, [organization]: next(now[organization] ?? nothing) }));
  const ids = [...layout.ungrouped, ...layout.groups.flatMap(group => group.pins)];
  const pages = ids.flatMap(id => pageResult(organization, id) ?? []);
  const all = [...everything(organization), ...pages];
  const resolve = (ids: readonly string[]): NavigatorPin[] =>
    ids.flatMap(id => {
      const item = all.find(at => at.id === id);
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
  const setPinned = (id: string, pinned: boolean) =>
    change(now =>
      pinned
        ? { ...without(now, id), ungrouped: [...without(now, id).ungrouped, id] }
        : without(now, id),
    );

  return {
    ids,
    /** The pinned pages, which ⌘K's own list doesn't hold. */
    pages,
    setPinned,
    groups: layout.groups.map(group => ({
      id: group.id,
      name: group.name,
      count: group.pins.length,
    })),
    groupOf: (id: string) => layout.groups.find(group => group.pins.includes(id))?.id,
    move: (id: string, to: string | undefined) =>
      change(now => {
        const rest = without(now, id);
        return to
          ? {
              ...rest,
              groups: rest.groups.map(group =>
                group.id === to ? { ...group, pins: [...group.pins, id] } : group,
              ),
            }
          : { ...rest, ungrouped: [...rest.ungrouped, id] };
      }),
    createGroupWith: (name: string, id: string) =>
      change(now => ({
        ...without(now, id),
        groups: [{ id: `group-${Date.now()}`, name, pins: [id] }, ...without(now, id).groups],
      })),
    navigator: (handlers: Handlers): NavigatorPins => ({
      ...handlers,
      labels: navigatorPinsLabels,
      ungrouped: resolve(layout.ungrouped),
      groups: layout.groups.map(group => ({ ...group, pins: resolve(group.pins) })),
      keys: ['⌘', 'P'],
      onUnpin: pin => setPinned(pin.id, false),
      onCreateGroup: name =>
        change(now => ({
          ...now,
          groups: [{ id: `group-${Date.now()}`, name, pins: [] }, ...now.groups],
        })),
      onRenameGroup: (group: NavigatorPinGroup, name) =>
        change(now => ({
          ...now,
          groups: now.groups.map(at => (at.id === group.id ? { ...at, name } : at)),
        })),
      onDeleteGroup: group =>
        change(now => ({ ...now, groups: now.groups.filter(at => at.id !== group.id) })),
      onMovePin: (pin, to) =>
        change(now => {
          const rest = without(now, pin.id);
          const put = (list: string[]) => [
            ...list.slice(0, to.index),
            pin.id,
            ...list.slice(to.index),
          ];
          return to.group
            ? {
                ...rest,
                groups: rest.groups.map(group =>
                  group.id === to.group ? { ...group, pins: put(group.pins) } : group,
                ),
              }
            : { ...rest, ungrouped: put(rest.ungrouped) };
        }),
      onMoveGroup: (group, index) =>
        change(now => {
          const moving = now.groups.find(at => at.id === group.id);
          const rest = now.groups.filter(at => at.id !== group.id);
          return moving
            ? { ...now, groups: [...rest.slice(0, index), moving, ...rest.slice(index)] }
            : now;
        }),
    }),
  };
}
