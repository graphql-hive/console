import type { Resolvers } from '../__generated__/types';
import { can } from '../answer/can';
import { pinId, pinsOf, unpin, type PinNode, type PinsNode } from '../world/pins';
import type { OrganizationNode, World } from '../world/world';

type Reference = {
  byId?: string | null;
  bySelector?: { organizationSlug: string } | null;
};

// Only a member has pins in an organization, and only their own.
function mine(world: World, reference: Reference): PinsNode | undefined {
  const organization = world.organizations.find(one =>
    reference.byId != null
      ? one.id === reference.byId
      : one === world.organization({ slug: reference.bySelector?.organizationSlug ?? '' }),
  );
  return organization && pinsOf(world, world.viewer, organization);
}

const refused = (message: string) => ({ ok: null, error: { message } });
const done = (
  pins: PinsNode,
  made: { pin?: PinNode; group?: PinsNode['groups'][number] } = {},
) => ({
  ok: { pins, pin: made.pin ?? null, group: made.group ?? null },
  error: null,
});

const noOrganization = 'Organization not found.';
const noPin = 'The pin does not exist.';
const noGroup = 'The pin group does not exist.';
const unnamed = 'A pin group needs a name.';

const visible = (world: World, pin: PinNode) =>
  pin.project === undefined || can(world, pin.project, 'project:describe');

const everyPin = (pins: PinsNode) =>
  [pins.ungrouped, ...pins.groups.map(group => group.pins)].flat();

function put(list: PinNode[], pin: PinNode, index: number | null | undefined) {
  list.splice(index == null ? list.length : Math.max(0, Math.min(index, list.length)), 0, pin);
}

function placeOf(
  world: World,
  organization: OrganizationNode,
  projectId?: string | null,
  targetId?: string | null,
) {
  const target = targetId == null ? undefined : world.target({ id: targetId });
  const project =
    target?.project ?? (projectId == null ? undefined : world.project({ id: projectId }));
  return project?.organization === organization ? { project, target } : {};
}

export const pinResolvers: Resolvers = {
  Organization: {
    viewerPins: (organization, _args, { world }) => pinsOf(world, world.viewer, organization),
  },
  ViewerPins: {
    ungrouped: (pins, _args, { world }) => pins.ungrouped.filter(pin => visible(world, pin)),
  },
  PinGroup: {
    pins: (group, _args, { world }) => group.pins.filter(pin => visible(world, pin)),
  },
  Pin: {
    project: pin => pin.project ?? null,
    target: pin => pin.target ?? null,
  },
  Mutation: {
    createPin: (_, { input }, { world }) => {
      const pins = mine(world, input.organization);
      if (!pins) {
        return refused(noOrganization);
      }
      const group =
        input.groupId == null ? undefined : pins.groups.find(one => one.id === input.groupId);
      if (input.groupId != null && !group) {
        return refused(noGroup);
      }
      // Pinning a page twice keeps the pin it already has, where it is.
      const known = everyPin(pins).find(pin => pin.url === input.url);
      if (known) {
        return done(pins, { pin: known });
      }
      const pin: PinNode = {
        id: pinId(pins.organization, world.viewer, 'pin'),
        type: input.type,
        url: input.url,
        label: input.label.trim() || input.url,
        ...placeOf(world, pins.organization, input.projectId, input.targetId),
      };
      (group?.pins ?? pins.ungrouped).push(pin);
      return done(pins, { pin });
    },
    deletePin: (_, { input }, { world }) => {
      const pins = mine(world, input.organization);
      if (!pins) {
        return refused(noOrganization);
      }
      return unpin(pins, input.pinId) ? done(pins) : refused(noPin);
    },
    movePin: (_, { input }, { world }) => {
      const pins = mine(world, input.organization);
      if (!pins) {
        return refused(noOrganization);
      }
      const group =
        input.groupId == null ? undefined : pins.groups.find(one => one.id === input.groupId);
      if (input.groupId != null && !group) {
        return refused(noGroup);
      }
      const pin = unpin(pins, input.pinId);
      if (!pin) {
        return refused(noPin);
      }
      put(group?.pins ?? pins.ungrouped, pin, input.index);
      return done(pins, { pin });
    },
    createPinGroup: (_, { input }, { world }) => {
      const pins = mine(world, input.organization);
      if (!pins) {
        return refused(noOrganization);
      }
      const name = input.name.trim();
      if (!name) {
        return refused(unnamed);
      }
      const pin = input.pinId == null ? undefined : unpin(pins, input.pinId);
      if (input.pinId != null && !pin) {
        return refused(noPin);
      }
      const group = {
        id: pinId(pins.organization, world.viewer, 'group'),
        name,
        pins: pin ? [pin] : [],
      };
      // Newest first, as the Navigator puts a new group above the others.
      pins.groups.unshift(group);
      return done(pins, { group });
    },
    updatePinGroup: (_, { input }, { world }) => {
      const pins = mine(world, input.organization);
      if (!pins) {
        return refused(noOrganization);
      }
      const group = pins.groups.find(one => one.id === input.groupId);
      const name = input.name.trim();
      if (!group) {
        return refused(noGroup);
      }
      if (!name) {
        return refused(unnamed);
      }
      group.name = name;
      return done(pins, { group });
    },
    deletePinGroup: (_, { input }, { world }) => {
      const pins = mine(world, input.organization);
      if (!pins) {
        return refused(noOrganization);
      }
      const index = pins.groups.findIndex(one => one.id === input.groupId);
      if (index < 0) {
        return refused(noGroup);
      }
      pins.groups.splice(index, 1);
      return done(pins);
    },
    movePinGroup: (_, { input }, { world }) => {
      const pins = mine(world, input.organization);
      if (!pins) {
        return refused(noOrganization);
      }
      const index = pins.groups.findIndex(one => one.id === input.groupId);
      const [group] = index < 0 ? [] : pins.groups.splice(index, 1);
      if (!group) {
        return refused(noGroup);
      }
      pins.groups.splice(Math.max(0, Math.min(input.index, pins.groups.length)), 0, group);
      return done(pins, { group });
    },
  },
};
