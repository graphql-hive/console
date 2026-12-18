import { notifyingOf, rulesOf } from './alerts';
import { historyOf } from './history';
import { idOf, nextOf } from './ids';
import { slugOf } from './slugs';
import type { Person, Pin, PinType } from './types';
import type { OrganizationNode, ProjectNode, TargetNode, World } from './world';

/** One pinned page. It is an address and a type; the place is kept so a lost place hides the pin. */
export type PinNode = {
  id: string;
  type: PinType;
  /** The path in the app, from the organization's slug on. */
  url: string;
  label: string;
  project?: ProjectNode;
  target?: TargetNode;
};

export type PinGroupNode = { id: string; name: string; pins: PinNode[] };

/** A person's pins in one organization: the loose ones, then their groups, each in its own order. */
export type PinsNode = {
  organization: OrganizationNode;
  ungrouped: PinNode[];
  groups: PinGroupNode[];
};

const held = new WeakMap<Person, WeakMap<OrganizationNode, PinsNode>>();

/** A fresh id for a pin or a group made in the session. */
export const pinId = (organization: OrganizationNode, person: Person, kind: 'pin' | 'group') =>
  idOf(kind, organization.id, person.key, 'session', String(nextOf('pins-made')));

// The addresses are the ones today's app gives these pages. A graph has no page of its own yet.
function written(world: World, organization: OrganizationNode, pin: Pin, key: string): PinNode[] {
  const project = world.projectsOf(organization).find(one => one.data.slug === pin.project);
  const target = project && world.targetsOf(project).find(one => one.data.slug === pin.target);
  if ((pin.project !== undefined && !project) || (pin.target !== undefined && !target)) {
    return [];
  }
  const place = [organization, project, target].flatMap(one => (one ? [slugOf(one)] : []));
  const base = `/${place.join('/')}`;
  const node = (url: string, label: string): PinNode[] => [
    {
      id: idOf('pin', organization.id, key),
      type: pin.type,
      url,
      label: pin.label ?? label,
      project,
      target,
    },
  ];
  switch (pin.type) {
    case 'PROJECT':
    case 'TARGET':
      return node(base, place.at(-1) ?? '');
    case 'GRAPH':
      return node(`${base}?graph=${encodeURIComponent(pin.of ?? '')}`, pin.of ?? '');
    case 'PAGE':
      return node(`${base}/${pin.of ?? ''}`, pin.of ?? '');
    case 'ALERT_RULE': {
      const rule = target && rulesOf(target).find(one => one.data.name === pin.of);
      return rule ? node(`${base}/alerts/${rule.id}`, rule.data.name) : [];
    }
    case 'SAVED_FILTER': {
      const filter = project && notifyingOf(project).filters.find(one => one.data.name === pin.of);
      return filter ? node(`${base}/insights?viewId=${filter.id}`, filter.data.name) : [];
    }
    case 'SCHEMA_CHECK': {
      const check = target && historyOf(target).checks.find(one => one.check.service === pin.of);
      return check ? node(`${base}/checks/${check.id}`, pin.of ?? '') : [];
    }
  }
}

/** What a person pinned in an organization, as lists a mutation can change. */
export function pinsOf(world: World, person: Person, organization: OrganizationNode): PinsNode {
  const mine = held.get(person) ?? new WeakMap<OrganizationNode, PinsNode>();
  held.set(person, mine);
  let pins = mine.get(organization);
  if (!pins) {
    const data = world.belongingsOf(person)?.pins?.[organization.data.slug];
    const at = [person.key, organization.data.slug];
    pins = {
      organization,
      ungrouped: (data?.ungrouped ?? []).flatMap((pin, index) =>
        written(world, organization, pin, [...at, String(index)].join('/')),
      ),
      groups: (data?.groups ?? []).map(group => ({
        id: idOf('group', organization.id, ...at, group.name),
        name: group.name,
        pins: group.pins.flatMap((pin, index) =>
          written(world, organization, pin, [...at, group.name, String(index)].join('/')),
        ),
      })),
    };
    mine.set(organization, pins);
  }
  return pins;
}

const everyList = (world: World, organization: OrganizationNode): PinNode[][] =>
  world.membersOf(organization).flatMap(member => {
    const pins = pinsOf(world, member.person, organization);
    return [pins.ungrouped, ...pins.groups.map(group => group.pins)];
  });

const addressOf = (place: OrganizationNode | ProjectNode | TargetNode): string =>
  'project' in place
    ? `${addressOf(place.project)}/${slugOf(place)}`
    : 'organization' in place
      ? `${addressOf(place.organization)}/${slugOf(place)}`
      : `/${slugOf(place)}`;

/**
 * Renames a place and takes every member's pins along to its new address. Called in place of
 * `rename`, since the pins have to be read while the old address still holds.
 */
export function renameWithPins(
  world: World,
  place: OrganizationNode | ProjectNode | TargetNode,
  rename: () => void,
): void {
  const organization =
    'project' in place
      ? place.project.organization
      : 'organization' in place
        ? place.organization
        : place;
  const lists = everyList(world, organization);
  const from = addressOf(place);
  const was = slugOf(place);
  rename();
  const to = addressOf(place);
  for (const pin of lists.flat()) {
    if (pin.url === from || pin.url.startsWith(`${from}/`) || pin.url.startsWith(`${from}?`)) {
      pin.url = to + pin.url.slice(from.length);
      if (pin.label === was && pin.url === to) {
        pin.label = slugOf(place);
      }
    }
  }
}

/** Takes away every member's pins of a project or a target that is being deleted. */
export function dropPinsOf(world: World, place: ProjectNode | TargetNode): void {
  const organization = 'project' in place ? place.project.organization : place.organization;
  for (const list of everyList(world, organization)) {
    for (let index = list.length - 1; index >= 0; index--) {
      const pin = list[index];
      if (pin?.target === place || pin?.project === place) {
        list.splice(index, 1);
      }
    }
  }
}

/** Takes a pin out of wherever it is. */
export function unpin(pins: PinsNode, id: string): PinNode | undefined {
  for (const list of [pins.ungrouped, ...pins.groups.map(group => group.pins)]) {
    const index = list.findIndex(pin => pin.id === id);
    if (index >= 0) {
      return list.splice(index, 1)[0];
    }
  }
  return undefined;
}
