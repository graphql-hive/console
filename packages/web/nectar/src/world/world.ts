import { idOf, nextOf } from './ids';
import { slugOf } from './slugs';
import type {
  Assignment,
  Member,
  Organization,
  Person,
  Plan,
  Project,
  Role,
  Target,
  Viewer,
} from './types';

export type OrganizationNode = { id: string; data: Organization };
export type RoleNode = { id: string; data: Role; organization: OrganizationNode };
export type MemberNode = {
  id: string;
  data: Member;
  organization: OrganizationNode;
  person: Person;
  role: RoleNode;
  /** The projects the role reaches, as an edit left them. The whole organization when left out. */
  assigned?: readonly Assignment[];
};
export type ProjectNode = { id: string; data: Project; organization: OrganizationNode };
export type TargetNode = { id: string; data: Target; project: ProjectNode };

/** The organizations as written, with ids and the ways to find each thing in them. */
export type World = {
  /** The person the session is signed in as. */
  readonly viewer: Person;
  /** Signs the session in as another person, by `Person.key`. */
  viewAs(person: string): void;
  /** What the world writes as a person's own, which it only does for its viewer. */
  belongingsOf(person: Person): Viewer | undefined;
  /** One of the people, by the short name the world refers to them by. */
  person(key: string): Person | undefined;
  /** The organizations the viewer is a member of, in the order written. */
  organizations: readonly OrganizationNode[];
  /** Every organization, the viewer's or not: an invitation may be to one they are not in yet. */
  everyOrganization: readonly OrganizationNode[];
  organization(reference: { slug: string } | { id: string }): OrganizationNode | undefined;
  project(reference: { id: string }): ProjectNode | undefined;
  target(reference: { id: string }): TargetNode | undefined;
  projectsOf(organization: OrganizationNode): readonly ProjectNode[];
  targetsOf(project: ProjectNode): readonly TargetNode[];
  membersOf(organization: OrganizationNode): readonly MemberNode[];
  rolesOf(organization: OrganizationNode): readonly RoleNode[];
  /** Makes an organization, which has to name the viewer as its owner. */
  addOrganization(organization: Organization): OrganizationNode;
  removeOrganization(organization: OrganizationNode): void;
  /** Puts a new member last in an organization. */
  addMember(organization: OrganizationNode, member: Member): MemberNode;
  /** Hands an organization to one of its members. */
  setOwner(member: MemberNode): void;
  /** Puts a new project first in an organization, as the API lists the newest first. */
  addProject(organization: OrganizationNode, project: Project): ProjectNode;
  removeProject(project: ProjectNode): void;
  /** Puts a new target last in a project. */
  addTarget(project: ProjectNode, target: Target): TargetNode;
  removeTarget(target: TargetNode): void;
  /** Puts a new role last in an organization. */
  addRole(organization: OrganizationNode, role: Role): RoleNode;
  removeRole(role: RoleNode): void;
  removeMember(member: MemberNode): void;
  /** Moves an organization to another plan, with the operations a month it has bought. */
  setPlan(organization: OrganizationNode, plan: Plan, operations: number | undefined): void;
};

export type WorldInput = {
  people: readonly Person[];
  viewer: Viewer;
  organizations: readonly Organization[];
};

const unique = (kind: string, names: readonly string[]) => {
  const seen = new Set<string>();
  for (const name of names) {
    if (seen.has(name)) {
      throw new Error(`Nectar world: ${kind} "${name}" is written twice.`);
    }
    seen.add(name);
  }
};

export function createWorld(input: WorldInput): World {
  // Copies, so what a session changes about a person stays in its own world.
  const people = new Map(input.people.map(person => [person.key, { ...person }]));
  const called = (key: string): Person => {
    const person = people.get(key);
    if (!person) {
      throw new Error(`Nectar world: the viewer "${key}" is not one of the people.`);
    }
    return person;
  };
  let viewer = called(input.viewer.person);
  unique(
    'organization',
    input.organizations.map(organization => organization.slug),
  );

  const organizations: OrganizationNode[] = [];
  const projects = new Map<OrganizationNode, ProjectNode[]>();
  const targets = new Map<ProjectNode, TargetNode[]>();
  const members = new Map<OrganizationNode, MemberNode[]>();
  const roles = new Map<OrganizationNode, RoleNode[]>();
  const byId = {
    organization: new Map<string, OrganizationNode>(),
    project: new Map<string, ProjectNode>(),
    target: new Map<string, TargetNode>(),
  };

  // What an organization's ids are made from: its slug as written, which a rename leaves alone.
  const keys = new WeakMap<OrganizationNode, string>();
  const keyOf = (organization: OrganizationNode) => keys.get(organization) ?? organization.id;

  // Something made in the session is numbered, so making a slug again never gives an id twice.
  function placeProject(organization: OrganizationNode, data: Project, made = false): ProjectNode {
    const at = made
      ? ([organization.id, 'made', String(nextOf('world-project'))] as const)
      : ([organization.data.slug, data.slug] as const);
    const project: ProjectNode = { id: idOf('project', ...at), data, organization };
    byId.project.set(project.id, project);
    unique(
      `target in ${at.join('/')}`,
      data.targets.map(target => target.slug),
    );
    targets.set(
      project,
      data.targets.map((targetData): TargetNode => {
        const target: TargetNode = {
          id: idOf('target', ...at, targetData.slug),
          data: targetData,
          project,
        };
        byId.target.set(target.id, target);
        return target;
      }),
    );
    return project;
  }

  function placeMember(organization: OrganizationNode, member: Member): MemberNode {
    const { slug } = organization.data;
    const key = keyOf(organization);
    const person = people.get(member.person);
    const role = (roles.get(organization) ?? []).find(node => node.data.name === member.role);
    if (!person) {
      throw new Error(
        `Nectar world: ${slug} has a member "${member.person}" who is not one of the people.`,
      );
    }
    if (!role) {
      throw new Error(
        `Nectar world: ${slug} gives ${member.person} the role "${member.role}", which it does not have.`,
      );
    }
    return {
      id: idOf('member', key, member.person),
      data: member,
      organization,
      person,
      role,
      assigned: member.assigned,
    };
  }

  function placeOrganization(data: Organization, made = false): OrganizationNode {
    const organization: OrganizationNode = {
      id: made
        ? idOf('organization', 'made', String(nextOf('world-organization')))
        : idOf('organization', data.slug),
      data,
    };
    const key = made ? organization.id : data.slug;
    keys.set(organization, key);
    organizations.push(organization);
    byId.organization.set(organization.id, organization);

    unique(
      `role in ${data.slug}`,
      data.roles.map(role => role.name),
    );
    const organizationRoles = data.roles.map(
      (role): RoleNode => ({ id: idOf('role', key, role.name), data: role, organization }),
    );
    roles.set(organization, organizationRoles);

    unique(
      `member of ${data.slug}`,
      data.members.map(member => member.person),
    );
    members.set(
      organization,
      data.members.map(member => placeMember(organization, member)),
    );
    if (data.members.filter(member => member.owner).length !== 1) {
      throw new Error(`Nectar world: ${data.slug} needs exactly one owner.`);
    }
    for (const one of data.viewAs ?? []) {
      if (!data.members.some(member => member.person === one.person)) {
        throw new Error(
          `Nectar world: ${data.slug} can be viewed as "${one.person}", who is not a member of it.`,
        );
      }
    }

    unique(
      `project in ${data.slug}`,
      data.projects.map(project => project.slug),
    );
    projects.set(
      organization,
      data.projects.map(project => placeProject(organization, project, made)),
    );
    return organization;
  }

  for (const data of input.organizations) {
    placeOrganization(data);
  }

  const membersOf = (organization: OrganizationNode) => members.get(organization) ?? [];

  return {
    get viewer() {
      return viewer;
    },
    viewAs(key) {
      viewer = called(key);
    },
    belongingsOf: person => (person.key === input.viewer.person ? input.viewer : undefined),
    person: key => people.get(key),
    // Read each time, since the viewer can leave one.
    get organizations() {
      return organizations.filter(organization =>
        membersOf(organization).some(member => member.person === viewer),
      );
    },
    everyOrganization: organizations,
    addOrganization: data => placeOrganization(data, true),
    removeOrganization(organization) {
      organizations.splice(organizations.indexOf(organization), 1);
      byId.organization.delete(organization.id);
      for (const project of projects.get(organization) ?? []) {
        byId.project.delete(project.id);
        for (const target of targets.get(project) ?? []) {
          byId.target.delete(target.id);
        }
      }
    },
    addMember(organization, data) {
      const member = placeMember(organization, data);
      members.set(organization, [...membersOf(organization), member]);
      return member;
    },
    setOwner(member) {
      for (const one of membersOf(member.organization)) {
        if (one.data.owner || one === member) {
          one.data = { ...one.data, owner: one === member };
        }
      }
    },
    organization: reference =>
      'id' in reference
        ? byId.organization.get(reference.id)
        : organizations.find(organization => slugOf(organization) === reference.slug),
    project: reference => byId.project.get(reference.id),
    target: reference => byId.target.get(reference.id),
    projectsOf: organization => projects.get(organization) ?? [],
    targetsOf: project => targets.get(project) ?? [],
    membersOf,
    rolesOf: organization => roles.get(organization) ?? [],
    addProject(organization, data) {
      const project = placeProject(organization, data, true);
      projects.set(organization, [project, ...(projects.get(organization) ?? [])]);
      return project;
    },
    removeProject(project) {
      projects.set(
        project.organization,
        (projects.get(project.organization) ?? []).filter(one => one !== project),
      );
      byId.project.delete(project.id);
      for (const target of targets.get(project) ?? []) {
        byId.target.delete(target.id);
      }
    },
    addTarget(project, data) {
      const list = targets.get(project) ?? [];
      const target: TargetNode = {
        id: idOf('target', project.id, 'made', String(nextOf('world-target'))),
        data,
        project,
      };
      byId.target.set(target.id, target);
      targets.set(project, [...list, target]);
      return target;
    },
    removeTarget(target) {
      targets.set(
        target.project,
        (targets.get(target.project) ?? []).filter(one => one !== target),
      );
      byId.target.delete(target.id);
    },
    addRole(organization, data) {
      const list = roles.get(organization) ?? [];
      const role: RoleNode = {
        id: idOf('role', organization.id, 'made', String(nextOf('world-role'))),
        data,
        organization,
      };
      roles.set(organization, [...list, role]);
      return role;
    },
    removeRole(role) {
      roles.set(
        role.organization,
        (roles.get(role.organization) ?? []).filter(one => one !== role),
      );
    },
    setPlan(organization, plan, operations) {
      // A new object, so what was counted for the old plan is counted again.
      organization.data = { ...organization.data, plan, operations };
    },
    removeMember(member) {
      members.set(
        member.organization,
        membersOf(member.organization).filter(one => one !== member),
      );
    },
  };
}
