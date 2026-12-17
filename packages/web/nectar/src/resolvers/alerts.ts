import type {
  AddMetricAlertRuleInput,
  Resolvers,
  UpdateMetricAlertRuleInput,
} from '../__generated__/types';
import { allowed, can } from '../answer/can';
import { connection } from '../answer/connection';
import { projectBy, targetBy } from '../answer/find';
import {
  channelNode,
  channelsFor,
  channelsOf,
  evaluate,
  notifyingOf,
  reaches,
  removeChannel,
  rulesLimit,
  rulesOf,
  schemaAlertsOf,
  stateLogDays,
  type ChannelNode,
  type IncidentNode,
  type RuleNode,
  type StateChangeNode,
} from '../world/alerts';
import { confirm, silence } from '../world/deliveries';
import { idOf } from '../world/ids';
import { ago } from '../world/time';
import { retentionDays } from '../world/traffic';
import type { AlertRule } from '../world/types';
import type { ProjectNode, TargetNode, World } from '../world/world';

const day = 86_400_000;
const minutesPerDay = 1440;
// The API's bounds for a rule's window: a minute to seven days.
const longestWindow = 7 * minutesPerDay;

const iso = (moment: number) => new Date(moment).toISOString();

// State changes are only kept for as long as the plan says.
const kept = (rule: RuleNode, now: Date) => {
  const from = now.getTime() - stateLogDays[rule.target.project.organization.data.plan] * day;
  return (change: StateChangeNode) => change.at >= from;
};

const between = (from: string, to: string) => {
  const [start, end] = [new Date(from).getTime(), new Date(to).getTime()];
  return (change: StateChangeNode) => change.at >= start && change.at <= end;
};

const newestFirst = (a: StateChangeNode, b: StateChangeNode) => b.at - a.at;

const channel = {
  name: (node: ChannelNode) => node.data.name,
  type: (node: ChannelNode) => node.data.type,
  disabledAt: (node: ChannelNode, _args: unknown, { now }: { now: Date }) =>
    node.data.disabled ? ago(now, node.data.disabled.ago) : null,
  disabledBy: (node: ChannelNode, _args: unknown, { world }: { world: World }) =>
    (node.data.disabled?.by && world.person(node.data.disabled.by)) || null,
};
const posting = { ...channel, endpoint: (node: ChannelNode) => node.data.to };

const projectOf = (world: World, input: { organizationSlug: string; projectSlug: string }) =>
  projectBy(world, { bySelector: input });

/** The projects that may use a channel. */
export const projectsUsing = (world: World, channel: ChannelNode) =>
  world.projectsOf(channel.organization).filter(project => reaches(channel, project));

export const canChange = (world: World, channel: ChannelNode) =>
  projectsUsing(world, channel).some(project => can(world, project, 'alert:modify'));

// A channel is changed by whoever may change alerts in one of the projects that use it.
export function changeable(world: World, channel: ChannelNode): void {
  if (!canChange(world, channel)) {
    throw new Error("Missing permission for performing 'alert:modify' on resource");
  }
}

/** Takes a channel away from one project: its rules and schema notifications stop reaching it. */
export function leave(world: World, channel: ChannelNode, project: ProjectNode): void {
  if (channel.all) {
    channel.all = false;
    channel.projects = new Set(world.projectsOf(channel.organization).map(one => one.id));
  }
  channel.projects.delete(project.id);
  if (channel.projects.size === 0) {
    removeChannel(channel);
  }
  for (const rule of world.targetsOf(project).flatMap(target => rulesOf(target))) {
    rule.channels = rule.channels.filter(one => one !== channel);
  }
  const alerts = schemaAlertsOf(project, world.targetsOf(project));
  alerts.splice(0, alerts.length, ...alerts.filter(one => one.channel !== channel));
}

export const channelBy = (world: World, id: string) =>
  world.organizations.flatMap(organization => channelsOf(organization)).find(one => one.id === id);

// The API's limits and wording for a channel's name and where it sends.
export const nameProblem = (name: string) =>
  name.length === 0
    ? 'Name is required'
    : name.length > 100
      ? 'Name must be at most 100 characters long'
      : null;
export const slackProblem = (name: string) =>
  name.length === 0
    ? 'Slack channel is required, e.g. #alerts'
    : name.length > 80
      ? 'Slack channel must be at most 80 characters long'
      : null;
export const endpointProblem = (endpoint: string) =>
  !/^https?:\/\/[^\s/]+/.test(endpoint)
    ? 'Must be a valid URL, e.g. https://example.com/webhook'
    : endpoint.length > 500
      ? 'URL must be at most 500 characters long'
      : null;

const checkInput = (inputErrors: {
  name?: string | null;
  slackChannel?: string | null;
  webhookEndpoint?: string | null;
}) =>
  inputErrors.name || inputErrors.slackChannel || inputErrors.webhookEndpoint
    ? {
        ok: null,
        error: {
          message: 'Please check your input.',
          inputErrors: {
            name: inputErrors.name ?? null,
            slackChannel: inputErrors.slackChannel ?? null,
            webhookEndpoint: inputErrors.webhookEndpoint ?? null,
          },
        },
      }
    : undefined;

const refused = (message: string) => ({ ok: null, error: { message } });

// An add sends every field; an edit sends the ones to change.
type RuleFields = Omit<AddMetricAlertRuleInput, 'target'> &
  Pick<UpdateMetricAlertRuleInput, 'enabled'>;
type RuleInput = { [Field in keyof RuleFields]?: RuleFields[Field] | null };

/** What a rule would be after an add or an edit, or the API's reason it can't be. */
function ruleFrom(
  world: World,
  target: TargetNode,
  input: RuleInput,
  standing?: RuleNode,
): { data: AlertRule; channels: ChannelNode[]; filter: RuleNode['filter'] } | string {
  const before = standing?.data;
  const type = input.type ?? before?.type ?? 'TRAFFIC';
  const metric = input.metric ?? (input.type ? undefined : before?.metric);
  if (type === 'LATENCY' && !metric) {
    return 'Metric is required for LATENCY alert type.';
  }
  if (type !== 'LATENCY' && metric) {
    return 'Metric should only be set for LATENCY alert type.';
  }
  const windowMinutes = input.timeWindowMinutes ?? before?.windowMinutes ?? 0;
  if (!Number.isInteger(windowMinutes) || windowMinutes < 1 || windowMinutes > longestWindow) {
    return `Time window must be a whole number of minutes between 1 and ${longestWindow} (7 days).`;
  }
  if (windowMinutes >= longestWindow && windowMinutes % minutesPerDay !== 0) {
    return 'Time windows of 7 days or more must be a whole number of days.';
  }
  const thresholdType = input.thresholdType ?? before?.thresholdType ?? 'FIXED_VALUE';
  const retention = retentionDays[target.project.organization.data.plan];
  if (thresholdType === 'PERCENTAGE_CHANGE' && windowMinutes * 2 > retention * minutesPerDay) {
    return `A PERCENTAGE_CHANGE rule reads twice its time window (${windowMinutes * 2} minutes), more than the organization's retention of ${retention} days.`;
  }
  const channels = input.channelIds
    ? channelsFor(target.project).filter(one => input.channelIds!.includes(one.id))
    : (standing?.channels ?? []);
  if (input.channelIds && channels.length !== input.channelIds.length) {
    return 'All notification channels must belong to the same project as the target.';
  }
  // The API keeps the filter a rule has when an edit sends none.
  const filter =
    input.savedFilterId == null
      ? standing?.filter
      : notifyingOf(target.project).filters.find(one => one.id === input.savedFilterId);
  if (input.savedFilterId != null && !filter) {
    return 'Saved filter must belong to the same project as the target.';
  }
  if (input.savedFilterId != null && filter?.data.visibility !== 'SHARED') {
    return 'Only shared filters can be attached to alerts.';
  }
  return {
    channels,
    filter,
    data: {
      name: input.name ?? before?.name ?? '',
      type,
      metric: metric ?? undefined,
      threshold: input.thresholdValue ?? before?.threshold ?? 0,
      thresholdType,
      direction: input.direction ?? before?.direction ?? 'ABOVE',
      windowMinutes,
      confirmationMinutes: input.confirmationMinutes ?? before?.confirmationMinutes ?? 0,
      severity: input.severity ?? before?.severity ?? 'WARNING',
      channels: channels.map(one => one.data.name),
      filter: filter?.data.name,
      by: before?.by ?? world.viewer.key,
      created: before?.created ?? {},
      updated: before ? {} : undefined,
      updatedBy: before ? world.viewer.key : undefined,
      enabled: input.enabled ?? before?.enabled ?? true,
    },
  };
}

const ruleBy = (world: World, project: ProjectNode | undefined, id: string) =>
  project &&
  world
    .targetsOf(project)
    .flatMap(target => rulesOf(target))
    .find(rule => rule.id === id);

export const alertResolvers: Resolvers = {
  Project: {
    alertChannels: project => channelsFor(project),
    alertChannel: (project, { id }) => channelsFor(project).find(one => one.id === id) ?? null,
    viewerCanModifyAlerts: (project, _args, { world }) => can(world, project, 'alert:modify'),
  },
  AlertSlackChannel: { ...channel, channel: node => node.data.to },
  AlertWebhookChannel: posting,
  TeamsWebhookChannel: posting,
  DiscordWebhookChannel: posting,
  Target: {
    viewerCanUseMetricAlertRules: () => true,
    metricAlertRulesLimit: () => rulesLimit,
    metricAlertStateLogRetentionDays: target => stateLogDays[target.project.organization.data.plan],
    metricAlertRules: target => rulesOf(target),
    metricAlertRule: (target, { id }) => rulesOf(target).find(rule => rule.id === id) ?? null,
    metricAlertRuleStateLog: (target, { from, to }, { now }) =>
      rulesOf(target)
        .flatMap(rule =>
          evaluate(rule, now).changes.filter(kept(rule, now)).filter(between(from, to)),
        )
        .sort(newestFirst),
  },
  MetricAlertRule: {
    name: rule => rule.data.name,
    type: rule => rule.data.type,
    metric: rule => rule.data.metric ?? null,
    thresholdType: rule => rule.data.thresholdType ?? 'FIXED_VALUE',
    thresholdValue: rule => rule.data.threshold,
    direction: rule => rule.data.direction ?? 'ABOVE',
    severity: rule => rule.data.severity,
    timeWindowMinutes: rule => rule.data.windowMinutes,
    confirmationMinutes: rule => rule.data.confirmationMinutes ?? 0,
    enabled: rule => rule.data.enabled !== false,
    channels: rule => rule.channels,
    // A private filter is hidden from everyone but its maker, as in the API.
    savedFilter: (rule, _args, { world }) =>
      rule.filter &&
      (rule.filter.data.visibility === 'SHARED' || rule.filter.data.by === world.viewer.key)
        ? rule.filter
        : null,
    createdAt: (rule, _args, { now }) => ago(now, rule.data.created),
    updatedAt: (rule, _args, { now }) => ago(now, rule.data.updated ?? rule.data.created),
    createdBy: (rule, _args, { world }) => world.person(rule.data.by) ?? null,
    updatedBy: (rule, _args, { world }) =>
      world.person(rule.data.updatedBy ?? rule.data.by) ?? null,
    state: (rule, _args, { now }) => evaluate(rule, now).state,
    lastEvaluatedAt: (rule, _args, { now }) => {
      const at = evaluate(rule, now).lastEvaluatedAt;
      return at == null ? null : iso(at);
    },
    lastTriggeredAt: (rule, _args, { now }) => {
      const at = evaluate(rule, now).lastTriggeredAt;
      return at == null ? null : iso(at);
    },
    currentIncident: (rule, _args, { now }) =>
      evaluate(rule, now).incidents.find(incident => incident.resolvedAt == null) ?? null,
    incidentCount: (rule, _args, { now }) => evaluate(rule, now).incidents.length,
    incidents: (rule, page, { now }) =>
      connection([...evaluate(rule, now).incidents].reverse(), page),
    eventCount: (rule, { from, to }, { now }) =>
      evaluate(rule, now).changes.filter(kept(rule, now)).filter(between(from, to)).length,
    stateLog: (rule, { from, to }, { now }) =>
      evaluate(rule, now)
        .changes.filter(kept(rule, now))
        .filter(between(from, to))
        .sort(newestFirst),
    stateAt: (rule, { timestamp }, { now }) => {
      const at = new Date(timestamp).getTime();
      return evaluate(rule, now).changes.findLast(change => change.at < at)?.to ?? 'NORMAL';
    },
  },
  MetricAlertRuleIncident: {
    startedAt: (incident: IncidentNode) => iso(incident.startedAt),
    resolvedAt: incident => (incident.resolvedAt == null ? null : iso(incident.resolvedAt)),
    currentValue: incident => incident.value,
    previousValue: incident => incident.previous,
    thresholdValue: incident => incident.threshold,
    stateLog: (incident, _args, { now }) => incident.log.filter(kept(incident.rule, now)),
  },
  MetricAlertRuleStateChange: {
    createdAt: change => iso(change.at),
    fromState: change => change.from,
    toState: change => change.to,
    value: change => change.value,
    previousValue: change => change.previous,
    thresholdValue: change => change.threshold,
    rule: change => change.rule,
  },
  Mutation: {
    addAlertChannel: (_, { input }, { world, now }) => {
      const project = projectOf(world, input);
      if (!project) {
        throw new Error('Project not found.');
      }
      allowed(world, project, 'alert:modify');
      const slack = input.type === 'SLACK';
      const to = (slack ? input.slack?.channel : input.webhook?.endpoint) ?? '';
      const wrong = checkInput({
        name: nameProblem(input.name),
        slackChannel: slack ? slackProblem(to) : null,
        webhookEndpoint: slack ? null : endpointProblem(to),
      });
      if (wrong) {
        return wrong;
      }
      const channels = channelsOf(project.organization);
      const addedAlertChannel = channelNode(
        project.organization,
        project.id,
        { name: input.name, type: input.type, to },
        `made ${channels.length + 1}`,
        [project.id],
      );
      channels.unshift(addedAlertChannel);
      silence(addedAlertChannel, Number.NEGATIVE_INFINITY, now.getTime());
      confirm(addedAlertChannel, 'created', now);
      return { ok: { addedAlertChannel, updatedProject: project }, error: null };
    },
    updateAlertChannel: (_, { input }, { world, now }) => {
      const project = projectOf(world, input);
      const updatedAlertChannel =
        project && channelsFor(project).find(one => one.id === input.channelId);
      if (!project || !updatedAlertChannel) {
        return {
          ok: null,
          error: {
            message: 'Alert channel not found.',
            inputErrors: { name: null, slackChannel: null, webhookEndpoint: null },
          },
        };
      }
      allowed(world, project, 'alert:modify');
      const slack = updatedAlertChannel.data.type === 'SLACK';
      const wrong = checkInput({
        name: input.name == null ? null : nameProblem(input.name),
        slackChannel: !input.slack
          ? null
          : slack
            ? slackProblem(input.slack.channel)
            : 'Only a Slack channel has a Slack channel.',
        webhookEndpoint: !input.webhook
          ? null
          : slack
            ? 'A Slack channel has no endpoint.'
            : endpointProblem(input.webhook.endpoint),
      });
      if (wrong) {
        return wrong;
      }
      const before = updatedAlertChannel.data.to;
      updatedAlertChannel.data = {
        ...updatedAlertChannel.data,
        name: input.name ?? updatedAlertChannel.data.name,
        to: input.slack?.channel ?? input.webhook?.endpoint ?? before,
      };
      if (updatedAlertChannel.data.to !== before) {
        confirm(updatedAlertChannel, 'updated', now);
      }
      return { ok: { updatedAlertChannel }, error: null };
    },
    deleteAlertChannels: (_, { input }, { world }) => {
      const project = projectOf(world, input);
      if (!project) {
        throw new Error('Project not found.');
      }
      allowed(world, project, 'alert:modify');
      // Today's API deletes a project's channel. One that other projects use only leaves this one.
      for (const channel of channelsFor(project)) {
        if (input.channelIds.includes(channel.id)) {
          leave(world, channel, project);
        }
      }
      return { ok: { updatedProject: project }, error: null };
    },
    disableAlertChannel: (_, { input }, { world }) => {
      const disabledAlertChannel = channelBy(world, input.channelId);
      if (!disabledAlertChannel) {
        return refused('Alert channel not found.');
      }
      changeable(world, disabledAlertChannel);
      disabledAlertChannel.data = {
        ...disabledAlertChannel.data,
        disabled: disabledAlertChannel.data.disabled ?? { ago: {}, by: world.viewer.key },
      };
      return { ok: { disabledAlertChannel }, error: null };
    },
    enableAlertChannel: (_, { input }, { world, now }) => {
      const enabledAlertChannel = channelBy(world, input.channelId);
      if (!enabledAlertChannel) {
        return refused('Alert channel not found.');
      }
      changeable(world, enabledAlertChannel);
      const { disabled } = enabledAlertChannel.data;
      if (disabled) {
        // Nothing was sent while it was off, and its health starts over.
        silence(enabledAlertChannel, new Date(ago(now, disabled.ago)).getTime(), now.getTime());
      }
      enabledAlertChannel.data = { ...enabledAlertChannel.data, disabled: undefined };
      return { ok: { enabledAlertChannel }, error: null };
    },
    addMetricAlertRule: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        return refused('Target not found');
      }
      allowed(world, target, 'alert:modify');
      const rules = rulesOf(target);
      const made = ruleFrom(world, target, input);
      if (typeof made === 'string') {
        return refused(made);
      }
      if (rules.length >= rulesLimit) {
        return refused(`Limit of ${rulesLimit} metric alert rules per target reached.`);
      }
      const addedMetricAlertRule: RuleNode = {
        id: idOf('rule', target.id, 'made', String(rules.length + 1), made.data.name),
        target,
        ...made,
      };
      rules.unshift(addedMetricAlertRule);
      return { ok: { addedMetricAlertRule, updatedTarget: target }, error: null };
    },
    updateMetricAlertRule: (_, { input }, { world }) => {
      const project = projectBy(world, input.project);
      const updatedMetricAlertRule = ruleBy(world, project, input.ruleId);
      if (!project || !updatedMetricAlertRule) {
        return refused('Metric alert rule not found.');
      }
      allowed(world, project, 'alert:modify');
      const made = ruleFrom(world, updatedMetricAlertRule.target, input, updatedMetricAlertRule);
      if (typeof made === 'string') {
        return refused(made);
      }
      Object.assign(updatedMetricAlertRule, made);
      return { ok: { updatedMetricAlertRule }, error: null };
    },
    deleteMetricAlertRules: (_, { input }, { world }) => {
      const project = projectBy(world, input.project);
      if (!project) {
        return refused('Project not found.');
      }
      allowed(world, project, 'alert:modify');
      const deletedMetricAlertRuleIds: string[] = [];
      for (const target of world.targetsOf(project)) {
        const rules = rulesOf(target);
        for (const rule of rules.filter(one => input.ruleIds.includes(one.id))) {
          rules.splice(rules.indexOf(rule), 1);
          deletedMetricAlertRuleIds.push(rule.id);
        }
      }
      return { ok: { deletedMetricAlertRuleIds }, error: null };
    },
  },
};
