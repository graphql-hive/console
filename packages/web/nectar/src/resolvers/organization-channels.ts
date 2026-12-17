import type { Resolvers } from '../__generated__/types';
import { can, visibleProjects } from '../answer/can';
import {
  channelNode,
  channelsOf,
  reaches,
  removeChannel,
  rulesOf,
  schemaAlertsOf,
  type ChannelNode,
} from '../world/alerts';
import { confirm, silence } from '../world/deliveries';
import type { OrganizationNode, ProjectNode, World } from '../world/world';
import {
  canChange,
  channelBy,
  endpointProblem,
  leave,
  nameProblem,
  projectsUsing,
  slackProblem,
} from './alerts';

const missing = "Missing permission for performing 'alert:modify' on resource";

const mayChangeAlerts = (world: World, project: ProjectNode) => can(world, project, 'alert:modify');

// The channels of an organization the viewer has a reason to see: the ones their projects can use.
const seen = (world: World, organization: OrganizationNode): ChannelNode[] => {
  const projects = visibleProjects(world, organization);
  // Before there is a project, the role alone decides, so a new organization lists none.
  const may =
    projects.length === 0
      ? can(world, organization, 'alert:modify')
      : projects.some(project => mayChangeAlerts(world, project));
  if (!may) {
    throw new Error(missing);
  }
  return channelsOf(organization).filter(channel =>
    projects.some(project => reaches(channel, project)),
  );
};

const hostOf = (channel: ChannelNode) => {
  if (channel.data.type === 'SLACK') {
    return channel.data.to;
  }
  try {
    return new URL(channel.data.to).host;
  } catch {
    return '';
  }
};

const refused = (message: string) => ({ ok: null, error: { message, inputErrors: null } });

// The projects an input names, when the viewer may change alerts in each. Every project when the
// input names none, which takes that permission in all of them.
function chosen(
  world: World,
  organization: OrganizationNode,
  projectIds: readonly string[] | null | undefined,
): readonly ProjectNode[] | string {
  const all = world.projectsOf(organization);
  const projects =
    projectIds == null ? all : all.filter(project => projectIds.includes(project.id));
  if (projectIds != null && projects.length !== new Set(projectIds).size) {
    return 'A project was not found in this organization.';
  }
  if (projectIds != null && projects.length === 0) {
    return 'A channel needs at least one project.';
  }
  if (!projects.every(project => mayChangeAlerts(world, project))) {
    throw new Error(missing);
  }
  return projects;
}

export const organizationChannelResolvers: Resolvers = {
  Organization: {
    notificationChannels: (organization, _args, { world }) => seen(world, organization),
    notificationChannel: (organization, { id }, { world }) =>
      seen(world, organization).find(channel => channel.id === id) ?? null,
    viewerCanCreateNotificationChannels: (organization, _args, { world }) =>
      visibleProjects(world, organization).some(project => mayChangeAlerts(world, project)),
  },
  NotificationChannel: {
    channel: channel => channel,
    sendsTo: hostOf,
    allProjects: channel => channel.all,
    projects: (channel, _args, { world }) =>
      visibleProjects(world, channel.organization).filter(project => reaches(channel, project)),
    hiddenProjectsCount: (channel, _args, { world }) =>
      channel.all
        ? 0
        : projectsUsing(world, channel).length -
          visibleProjects(world, channel.organization).filter(project => reaches(channel, project))
            .length,
    metricAlertRulesCount: (channel, _args, { world }) =>
      projectsUsing(world, channel)
        .flatMap(project => world.targetsOf(project))
        .flatMap(target => rulesOf(target))
        .filter(rule => rule.channels.includes(channel)).length,
    schemaNotificationsCount: (channel, _args, { world }) =>
      projectsUsing(world, channel)
        .flatMap(project => schemaAlertsOf(project, world.targetsOf(project)))
        .filter(alert => alert.channel === channel).length,
    viewerCanModify: (channel, _args, { world }) => canChange(world, channel),
  },
  Mutation: {
    createNotificationChannel: (_, { input }, { world, now }) => {
      const reference = input.organization;
      const organization = world.organizations.find(one =>
        reference.byId != null
          ? one.id === reference.byId
          : one === world.organization({ slug: reference.bySelector?.organizationSlug ?? '' }),
      );
      if (!organization) {
        return refused('Organization not found.');
      }
      const projects = chosen(world, organization, input.projectIds);
      if (typeof projects === 'string') {
        return refused(projects);
      }
      const slack = input.type === 'SLACK';
      const to = (slack ? input.slack?.channel : input.webhook?.endpoint) ?? '';
      const inputErrors = {
        name: nameProblem(input.name),
        slackChannel: slack ? slackProblem(to) : null,
        webhookEndpoint: slack ? null : endpointProblem(to),
      };
      if (inputErrors.name || inputErrors.slackChannel || inputErrors.webhookEndpoint) {
        return { ok: null, error: { message: 'Please check your input.', inputErrors } };
      }
      const channels = channelsOf(organization);
      const notificationChannel = channelNode(
        organization,
        organization.id,
        {
          name: input.name,
          type: input.type,
          to,
          projects: input.projectIds == null ? 'all' : undefined,
        },
        `made ${channels.length + 1}`,
        input.projectIds == null ? [] : projects.map(project => project.id),
      );
      channels.unshift(notificationChannel);
      silence(notificationChannel, Number.NEGATIVE_INFINITY, now.getTime());
      confirm(notificationChannel, 'created', now);
      return { ok: { notificationChannel }, error: null };
    },
    updateNotificationChannelProjects: (_, { input }, { world }) => {
      const notificationChannel = channelBy(world, input.channelId);
      if (!notificationChannel) {
        return refused('Notification channel not found.');
      }
      const before = projectsUsing(world, notificationChannel);
      const after = chosen(world, notificationChannel.organization, input.projectIds);
      if (typeof after === 'string') {
        return refused(after);
      }
      const leaving = before.filter(project => !after.includes(project));
      // Taking a channel from a project is a change to that project's alerts too.
      if (!leaving.every(project => mayChangeAlerts(world, project))) {
        throw new Error(missing);
      }
      for (const project of leaving) {
        leave(world, notificationChannel, project);
      }
      notificationChannel.all = input.projectIds == null;
      notificationChannel.projects = new Set(
        input.projectIds == null ? [] : after.map(project => project.id),
      );
      // Leaving its last project took it off the list.
      if (!channelsOf(notificationChannel.organization).includes(notificationChannel)) {
        channelsOf(notificationChannel.organization).unshift(notificationChannel);
      }
      return { ok: { notificationChannel }, error: null };
    },
    deleteNotificationChannel: (_, { input }, { world }) => {
      const channel = channelBy(world, input.channelId);
      if (!channel) {
        return refused('Notification channel not found.');
      }
      const using = projectsUsing(world, channel);
      if (!using.every(project => mayChangeAlerts(world, project))) {
        throw new Error(missing);
      }
      for (const project of using) {
        leave(world, channel, project);
      }
      if (channelsOf(channel.organization).includes(channel)) {
        removeChannel(channel);
      }
      return { ok: { deletedNotificationChannelId: channel.id }, error: null };
    },
  },
};
