import type {
  BlockPickerGroup,
  BlockPickerItem,
} from '../components/blocks/editing/block-picker/block-picker';
import type { DashboardSize } from '../components/blocks/editing/dashboard/dashboard';

/** A block of the catalogue: its row in the picker, and what it needs before it is added. */
export type CatalogueBlock = Pick<BlockPickerItem, 'id' | 'icon' | 'title'> & {
  /** What it shows, before the sizes. */
  about: string;
  sizes: readonly DashboardSize[];
  /** Always on the dashboard, so it can't be added or swapped in. */
  system?: boolean;
};

type CatalogueGroup = {
  id: string;
  label: string;
  /** Blocks of this scope read one target, over a range. */
  scoped: boolean;
  blocks: CatalogueBlock[];
};

const all = ['s', 'm', 'l', 'full'] as const;

/** Figma's Block catalogue: the 19 blocks that can be added, by scope. */
export const blockCatalogue: CatalogueGroup[] = [
  {
    id: 'any',
    label: 'Any scope',
    scoped: true,
    blocks: [
      {
        id: 'stat-group',
        icon: 'squares-four',
        title: 'Stat group',
        about: 'Four numbers and their change',
        sizes: all,
      },
      {
        id: 'chart',
        icon: 'chart-line-up',
        title: 'Chart',
        about: 'Saved filter or by project',
        sizes: ['m', 'l', 'full'],
      },
    ],
  },
  {
    id: 'organization',
    label: 'Organization',
    scoped: false,
    blocks: [
      {
        id: 'attention',
        icon: 'warning',
        title: 'Needs attention',
        about: 'System block',
        sizes: ['m', 'l'],
        system: true,
      },
      {
        id: 'activity',
        icon: 'pulse',
        title: 'Activity',
        about: 'Latest events',
        sizes: ['s', 'm'],
      },
      { id: 'projects', icon: 'cube', title: 'Projects', about: 'Requests and checks', sizes: all },
      {
        id: 'usage',
        icon: 'chart-line-up',
        title: 'Usage',
        about: 'Operations against your plan',
        sizes: ['s', 'm', 'l'],
      },
      {
        id: 'members',
        icon: 'users',
        title: 'Members',
        about: 'Members and invitations',
        sizes: ['s', 'm'],
      },
      {
        id: 'tokens',
        icon: 'shield-check',
        title: 'Access tokens expiring',
        about: 'Tokens with an expiry date',
        sizes: ['s', 'm'],
      },
      {
        id: 'tickets',
        icon: 'info',
        title: 'Support tickets',
        about: 'Open tickets',
        sizes: ['s', 'm'],
      },
      {
        id: 'exports',
        icon: 'upload-simple',
        title: 'Exports',
        about: 'Audit log and invoices',
        sizes: ['s', 'm'],
      },
      {
        id: 'settings',
        icon: 'gear',
        title: 'Organization settings',
        about: 'SSO, policy, tokens, audit logs',
        sizes: ['s', 'm'],
      },
    ],
  },
  {
    id: 'project',
    label: 'Project',
    scoped: true,
    blocks: [
      {
        id: 'targets',
        icon: 'target',
        title: 'Targets',
        about: 'Latest version of each target',
        sizes: all,
      },
    ],
  },
  {
    id: 'target',
    label: 'Target',
    scoped: true,
    blocks: [
      {
        id: 'clients',
        icon: 'devices',
        title: 'Clients',
        about: 'Share of requests by client',
        sizes: ['s', 'm'],
      },
      {
        id: 'operations',
        icon: 'code',
        title: 'Operations',
        about: 'Busiest operations',
        sizes: ['m', 'l', 'full'],
      },
      {
        id: 'history',
        icon: 'git-commit',
        title: 'Schema history',
        about: 'Latest versions',
        sizes: ['s', 'm', 'l'],
      },
      {
        id: 'checks',
        icon: 'check-circle',
        title: 'Schema checks',
        about: 'Newest checks first',
        sizes: ['s', 'm', 'l'],
      },
      {
        id: 'unused',
        icon: 'brackets-curly',
        title: 'Unused fields',
        about: 'Fields no client queries',
        sizes: all,
      },
      {
        id: 'deprecated',
        icon: 'clock-counter-clockwise',
        title: 'Deprecated fields',
        about: 'Still called by clients',
        sizes: all,
      },
      {
        id: 'alert',
        icon: 'bell',
        title: 'Metric alert',
        about: 'One alert rule and its state',
        sizes: ['s', 'm'],
      },
    ],
  },
];

export const catalogueBlock = (id: string | undefined) => {
  for (const group of blockCatalogue) {
    const block = group.blocks.find(candidate => candidate.id === id);
    if (block) {
      return { block, group };
    }
  }
  return undefined;
};

const sizeNames: Record<DashboardSize, string> = { s: 'S', m: 'M', l: 'L', full: 'Full' };
export const sizeName = (size: DashboardSize): string => sizeNames[size];

type Narrowing = {
  scope: string;
  query: string;
  /** When swapping: the block that is replaced, and the size of the slot it leaves. */
  swap?: { id: string; size: DashboardSize };
};

/** The catalogue as the picker's groups, narrowed by scope and search, with what can't be chosen turned off. */
export function pickerGroups({ scope, query, swap }: Narrowing): BlockPickerGroup[] {
  const text = query.trim().toLowerCase();
  return (
    blockCatalogue
      // Saved filters: the blocks that can follow one.
      .filter(group => scope === 'all' || group.id === (scope === 'saved' ? 'any' : scope))
      .map(group => ({
        id: group.id,
        label: group.label,
        items: group.blocks
          .filter(block => `${block.title} ${block.about}`.toLowerCase().includes(text))
          .map(block => {
            const reason = block.system
              ? 'System block · already on your dashboard'
              : swap?.id === block.id
                ? 'This block'
                : swap && !block.sizes.includes(swap.size)
                  ? `Needs ${sizeName(block.sizes[0]!) === 'M' ? 'an M' : `a ${sizeName(block.sizes[0]!)}`} slot or wider`
                  : undefined;
            return {
              id: block.id,
              icon: block.icon,
              title: block.title,
              subtitle: reason ?? `${block.about} · ${block.sizes.map(sizeName).join(', ')}`,
              disabled: reason !== undefined,
            };
          }),
      }))
  );
}
