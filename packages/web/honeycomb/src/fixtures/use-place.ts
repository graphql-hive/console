import { useEffect, useState, type MouseEvent } from 'react';
import type { SidebarEntry } from '../components/navigation/sidebar/sidebar';
import { sidebars, withCurrent, type Scope } from './navigation';

export type Location = { section: string; page?: string };

/** The first page of a scope: a project's or a target's Overview. */
export const home = (scope: Scope): Location => {
  const first = sidebars[scope].items[0];
  return { section: first?.label ?? '', page: first?.pages?.[0]?.label };
};

const storageKey = 'honeycomb-foundry:sidebar-collapsed';

function useStoredCollapsed() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(storageKey) === 'true');
  useEffect(() => localStorage.setItem(storageKey, String(collapsed)), [collapsed]);
  return [collapsed, setCollapsed] as const;
}

/**
 * Stands in for a router in flow and screen previews: where the person is in each scope, the
 * Sidebar entries wired to go there, and whether the sidebar is collapsed (kept across reloads).
 * `start` is the page the starting scope opens on, its first page by default.
 */
export function usePlace(scope: Scope, start?: Location) {
  const [collapsed, setCollapsed] = useStoredCollapsed();
  const [locations, setLocations] = useState<Record<Scope, Location>>({
    organization: home('organization'),
    project: home('project'),
    target: home('target'),
    ...(start ? { [scope]: start } : {}),
  });
  const location = locations[scope];

  const go = (next: Location) => (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    setLocations(all => ({ ...all, [scope]: next }));
  };
  // A section with pages opens on its first page.
  const wire = (entry: SidebarEntry): SidebarEntry => ({
    ...entry,
    onClick: go({ section: entry.label, page: entry.pages?.[0]?.label }),
    pages: entry.pages?.map(page => ({
      ...page,
      onClick: go({ section: entry.label, page: page.label }),
    })),
  });
  const places = withCurrent(sidebars[scope], location.section, location.page);

  return {
    location,
    /** Goes straight to a page of any scope, as opening a pin does. */
    open: (at: Scope, next: Location) => setLocations(all => ({ ...all, [at]: next })),
    collapsed,
    setCollapsed,
    items: places.items.map(wire),
    footerItems: places.footerItems.map(wire),
  };
}
