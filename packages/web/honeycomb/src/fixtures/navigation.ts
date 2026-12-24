import type { SidebarEntry } from '../components/navigation/sidebar/sidebar';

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
      item('Projects', 'cube'),
      item('Membership', 'users', ['Members', 'Roles', 'Groups', 'Invitations']),
      item('Policy', 'shield-check'),
      item('Activity', 'pulse', ['Activity', 'Audit Log']),
      item('Notifications', 'bell-ringing', ['Channels', 'Email Deliveries']),
    ],
    footerItems: [
      item('Access Tokens', 'key'),
      item('Settings', 'gear', ['General', 'Integrations', 'Single sign-on']),
      item('Support', 'lifebuoy'),
      item('Subscription', 'credit-card'),
    ],
  },
  project: {
    items: [
      item('Overview', 'house'),
      item('Composition', 'graph'),
      item('Policy', 'shield-check'),
    ],
    footerItems: [item('Access Tokens', 'key'), item('Settings', 'gear')],
  },
  target: {
    items: [
      item('Overview', 'house'),
      // A Federation project. Other project types list Base Schema where Contracts is.
      item('Schema', 'tree-structure', [
        'Schema',
        'Proposals',
        'History',
        'Contracts',
        'Notifications',
        'CDN',
      ]),
      item('Checks', 'check-square-offset', ['Checks', 'Rules']),
      item('Insights', 'chart-line-up', ['Overview', 'Operations', 'Clients', 'Saved filters']),
      item('Traces', 'path'),
      item('Metric Alerts', 'bell', ['History', 'Rules']),
      item('Apps', 'squares-four', ['Apps', 'Rules']),
      item('Lab', 'flask'),
    ],
    footerItems: [item('Access Tokens', 'key'), item('Settings', 'gear')],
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
