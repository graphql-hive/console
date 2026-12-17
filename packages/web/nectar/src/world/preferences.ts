import type { ActivityKind } from './activity';
import { idOf, nextOf } from './ids';
import type { Duration, Person } from './types';
import type { OrganizationNode, TargetNode, World } from './world';

/** Something a person chose not to see: Getting started in an organization, or a banner on a target. */
export type HiddenNode = {
  id: string;
  /** The banner's name in the app. Getting started when left out. */
  banner?: string;
  organization: OrganizationNode;
  target?: TargetNode;
  ago: Duration;
};

/** What a person set for themselves, whichever organization they are in. */
export type PreferencesNode = {
  bellOnlyForAttention: boolean;
  activityKinds: ActivityKind[];
  hidden: HiddenNode[];
};

const held = new WeakMap<Person, PreferencesNode>();

export const hiddenId = (person: Person) =>
  idOf('hidden', person.key, 'session', String(nextOf('preferences-hid')));

/** A person's preferences, as something a mutation can change. Everyone starts with the defaults. */
export function preferencesOf(world: World, person: Person): PreferencesNode {
  let preferences = held.get(person);
  if (!preferences) {
    preferences = {
      bellOnlyForAttention: true,
      activityKinds: ['SCHEMA', 'ALERTS', 'ORGANIZATION'],
      hidden: (world.belongingsOf(person)?.hidden ?? []).flatMap((data, index) => {
        const organization = world.everyOrganization.find(
          one => one.data.slug === data.organization,
        );
        const project =
          organization &&
          world.projectsOf(organization).find(one => one.data.slug === data.project);
        const target =
          project && world.targetsOf(project).find(one => one.data.slug === data.target);
        return organization && (data.target === undefined || target)
          ? [
              {
                id: idOf('hidden', person.key, String(index)),
                banner: data.banner,
                organization,
                target,
                ago: data.ago,
              },
            ]
          : [];
      }),
    };
    held.set(person, preferences);
  }
  return preferences;
}
