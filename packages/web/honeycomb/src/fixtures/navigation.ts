import type { SidebarEntry } from '../sidebar/sidebar';

export type Scope = 'organization' | 'project' | 'target';

type Places = { items: SidebarEntry[]; footerItems: SidebarEntry[] };

const page = (label: string) => ({ label, href: `#${label.toLowerCase().replaceAll(' ', '-')}` });

const item = (label: string, icon: SidebarEntry['icon'], pages?: string[]): SidebarEntry => ({
  ...page(label),
  icon,
  pages: pages?.map(page),
});

/** The sidebar of each scope, as Figma's Sidebar lists them. */
export const sidebars: Record<Scope, Places> = {
  organization: {
    items: [
      item('Dashboard', 'house'),
      item('Membership', 'users', ['Members', 'Roles', 'Groups', 'Invitations']),
    ],
    footerItems: [
      item('Access Tokens', 'key'),
      item('Settings', 'gear', ['General', 'Integrations', 'Single sign-on']),
      item('Support', 'lifebuoy'),
      item('Subscription', 'credit-card'),
    ],
  },
  project: {
    items: [item('Targets', 'target'), item('Alerts', 'bell')],
    footerItems: [
      item('Access Tokens', 'key'),
      item('Settings', 'gear', ['General', 'Policy', 'Composition', 'Access Tokens']),
    ],
  },
  target: {
    items: [
      item('Overview', 'house'),
      item('Schema', 'tree-structure'),
      item('Checks', 'check-square-offset'),
      item('History', 'clock-counter-clockwise'),
      item('Insights', 'chart-line-up', ['Overview', 'Operations', 'Clients', 'Saved filters']),
      item('Traces', 'path'),
      item('Alerts', 'bell'),
      item('Apps', 'squares-four'),
      item('Lab', 'flask'),
    ],
    footerItems: [
      item('Settings', 'gear', [
        'General',
        'Base Schema',
        'Breaking Changes',
        'Schema Contracts',
        'Registry Tokens',
        'CDN Tokens',
      ]),
    ],
  },
};

/** Marks one section, and optionally one of its pages, as where the person is. */
export function withCurrent(places: Places, section: string, pageLabel?: string): Places {
  const mark = (entry: SidebarEntry): SidebarEntry => ({
    ...entry,
    current: entry.label === section && !pageLabel,
    pages: entry.pages?.map(entryPage => ({
      ...entryPage,
      current: entry.label === section && entryPage.label === pageLabel,
    })),
  });
  return { items: places.items.map(mark), footerItems: places.footerItems.map(mark) };
}
