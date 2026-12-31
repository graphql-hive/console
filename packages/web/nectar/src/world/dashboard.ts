import { idOf } from './ids';
import type { Person } from './types';
import type { OrganizationNode, ProjectNode, TargetNode } from './world';

export type BlockSize = 'S' | 'M' | 'L' | 'FULL';
export type BlockStyle = 'OPEN' | 'PANEL' | 'TRAY';

/** One block on a dashboard. `kind` is its name in the app's catalogue of blocks. */
export type BlockNode = {
  id: string;
  kind: string;
  size: BlockSize;
  style: BlockStyle;
  /** The one place a block reads. An organization-wide block has none. */
  project?: ProjectNode;
  target?: TargetNode;
  /** The filters and date range a block brought with it from the page it was added on. */
  settings?: Record<string, unknown>;
};

/** The block that is always on a dashboard. */
export const systemKind = 'attention';

// Hive's own layout, as the redesign draws the organization's home.
const hives: ReadonlyArray<Pick<BlockNode, 'kind' | 'size' | 'style'> & { scoped?: boolean }> = [
  { kind: systemKind, size: 'M', style: 'PANEL' },
  { kind: 'week', size: 'M', style: 'OPEN' },
  { kind: 'requests', size: 'FULL', style: 'PANEL' },
  { kind: 'latency', size: 'M', style: 'TRAY', scoped: true },
  { kind: 'clients', size: 'S', style: 'OPEN', scoped: true },
  { kind: 'members', size: 'S', style: 'PANEL' },
  { kind: 'usage', size: 'M', style: 'OPEN' },
  { kind: 'exports', size: 'S', style: 'OPEN' },
  { kind: 'settings', size: 'S', style: 'OPEN' },
];

/**
 * The layout everyone starts from. A block that reads one target is given the organization's
 * first, and is left out where there is none.
 */
export const defaultBlocks = (organization: OrganizationNode, target?: TargetNode): BlockNode[] =>
  hives.flatMap(({ scoped, ...block }) =>
    scoped && !target
      ? []
      : [
          {
            ...block,
            id: idOf('dashboard-block', organization.id, block.kind),
            ...(scoped && target ? { project: target.project, target } : {}),
          },
        ],
  );

const layouts = new WeakMap<Person, WeakMap<OrganizationNode, BlockNode[]>>();

/** A person's own layout of an organization's dashboard, once they have changed it. */
export const layoutOf = (person: Person, organization: OrganizationNode) =>
  layouts.get(person)?.get(organization);

export function setLayout(
  person: Person,
  organization: OrganizationNode,
  blocks: BlockNode[] | undefined,
): void {
  const mine = layouts.get(person) ?? new WeakMap<OrganizationNode, BlockNode[]>();
  layouts.set(person, mine);
  if (blocks) {
    mine.set(organization, blocks);
  } else {
    mine.delete(organization);
  }
}
