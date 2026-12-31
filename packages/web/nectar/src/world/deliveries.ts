import { evaluate, rulesOf, type AlertNode, type ChannelNode } from './alerts';
import { historyOf } from './history';
import { hash, idOf } from './ids';
import { invitationsOf } from './membership';
import { ago } from './time';
import { monthOf, operationsLimit } from './traffic';
import type { Person } from './types';
import type { OrganizationNode, TargetNode } from './world';

const day = 86_400_000;

/** How long the API keeps a delivery attempt (the TTL of its `outbound_deliveries` table). */
export const deliveryDays = 75;

/** The API calls a destination failing once this many of its newest attempts all failed. */
export const failureStreak = 10;

// The retries a job gets: the worker's own for a channel, `EMAIL_MAX_ATTEMPTS` for an email.
const channelAttempts = 25;
const emailAttempts = 5;

export const emailEvents = [
  'ORGANIZATION_INVITATION',
  'ORGANIZATION_OWNERSHIP_TRANSFER',
  'AUDIT_LOG_EXPORT',
  'USAGE_RATE_LIMIT_WARNING',
  'USAGE_RATE_LIMIT_EXCEEDED',
] as const;

export type EmailEvent = (typeof emailEvents)[number];

/** One attempt to reach a channel or an address. */
export type DeliveryNode = {
  at: number;
  event: 'SCHEMA_CHANGE' | 'METRIC_ALERT' | 'CHANNEL_CONFIRMATION' | EmailEvent;
  /** The channel's id, or the address. */
  destination: string;
  ok: boolean;
  statusCode: number | null;
  statusText: string;
  durationMs: number;
  attempt: number;
  maxAttempts: number;
  metadata: Record<string, string>;
};

/** Some attempts and the period they were asked for. */
export type DeliveryStatsNode = { attempts: readonly DeliveryNode[]; from: number; to: number };

// What each kind of destination answers when it takes a notification.
const accepted = {
  SLACK: { statusCode: null, statusText: 'ok' },
  WEBHOOK: { statusCode: 200, statusText: 'OK' },
  MSTEAMS_WEBHOOK: { statusCode: 202, statusText: 'Accepted' },
  DISCORD: { statusCode: 204, statusText: 'No Content' },
} as const;

const userAgent = 'Hive-Webhooks/demo';

type Sent = {
  event: 'schema_change' | 'metric_alert' | 'channel_confirmation';
  key: string;
  requestId: string;
  targetId?: string;
  schemaId?: string;
};

// What the API sends along to identify a notification: headers, or a Slack message's metadata.
const metadataOf = (channel: ChannelNode, sent: Sent): Record<string, string> =>
  channel.data.type === 'SLACK'
    ? {
        event_type: sent.event,
        hive_request_id: sent.requestId,
        ...(sent.targetId ? { hive_target_id: sent.targetId } : {}),
        ...(sent.schemaId ? { hive_schema_id: sent.schemaId } : {}),
        idempotency_key: sent.key,
        user_agent: userAgent,
      }
    : {
        'Hive-Request-ID': sent.requestId,
        'Hive-Event': sent.event,
        ...(sent.targetId ? { 'Hive-Target-ID': sent.targetId } : {}),
        ...(sent.schemaId ? { 'Hive-Schema-ID': sent.schemaId } : {}),
        'User-Agent': userAgent,
        'Idempotency-Key': sent.key,
      };

const tookMs = (key: string) => 90 + (hash(key) % 400);

// The spans a channel was sent nothing in: before it was made, and while it was turned off.
const quiet = new WeakMap<ChannelNode, Array<readonly [from: number, to: number]>>();

/** Marks a span a channel was sent nothing in, when a mutation makes it or turns it back on. */
export function silence(channel: ChannelNode, from: number, to: number): void {
  quiet.set(channel, [...(quiet.get(channel) ?? []), [from, to]]);
}

const said = new WeakMap<ChannelNode, DeliveryNode[]>();

/** Records the message the API sends a channel when it is made or moved. */
export function confirm(channel: ChannelNode, kind: 'created' | 'updated', now: Date): void {
  const key = `channel-confirmation:${kind}:${channel.id}`;
  const made = said.get(channel) ?? [];
  made.push({
    at: now.getTime(),
    event: 'CHANNEL_CONFIRMATION',
    destination: channel.id,
    ok: true,
    ...accepted[channel.data.type],
    durationMs: tookMs(`${key}/${made.length}`),
    attempt: 1,
    maxAttempts: 1,
    metadata: metadataOf(channel, {
      event: 'channel_confirmation',
      key,
      requestId: idOf('request', key, String(made.length)),
    }),
  });
  said.set(channel, made);
}

const disabledAt = (channel: ChannelNode, now: Date) =>
  channel.data.disabled ? new Date(ago(now, channel.data.disabled.ago)).getTime() : undefined;

/**
 * Every attempt to reach a channel that the API still holds, newest first: one for each schema
 * change of a target it is told about and each time one of its rules started or stopped firing.
 * A channel that is failing refuses each of them, again and again as the worker retries.
 */
export function channelDeliveries(
  channel: ChannelNode,
  inProject: readonly TargetNode[],
  alerts: readonly AlertNode[],
  now: Date,
): DeliveryNode[] {
  const end = now.getTime();
  const stop = disabledAt(channel, now) ?? Number.POSITIVE_INFINITY;
  const failingFrom = channel.data.failing
    ? new Date(ago(now, channel.data.failing.since)).getTime()
    : Number.POSITIVE_INFINITY;
  const spans = quiet.get(channel) ?? [];
  const silent = (at: number) => at >= stop || spans.some(([from, to]) => at >= from && at < to);

  const sent: Array<Sent & { at: number }> = [];
  for (const alert of alerts) {
    if (alert.channel !== channel) {
      continue;
    }
    for (const version of historyOf(alert.target).versions) {
      // The API only tells a channel about a publish that changed something or does not compose.
      if (version.changes.length > 0 || version.composed.errors.length > 0) {
        sent.push({
          at: new Date(ago(now, version.publish.ago)).getTime(),
          event: 'schema_change',
          key: `schema-change:${version.id}:${channel.id}`,
          requestId: idOf('request', version.id),
          targetId: alert.target.id,
          schemaId: version.id,
        });
      }
    }
  }
  for (const target of inProject) {
    for (const rule of rulesOf(target)) {
      if (!rule.channels.includes(channel)) {
        continue;
      }
      for (const change of evaluate(rule, now).changes) {
        const fired = change.from === 'PENDING' && change.to === 'FIRING';
        const resolved = change.from === 'RECOVERING' && change.to === 'NORMAL';
        if (fired || resolved) {
          sent.push({
            at: change.at,
            event: 'metric_alert',
            key: `metric-alert:${change.id}:${channel.id}`,
            // The state change's id is the request id, as in the API.
            requestId: change.id,
            targetId: target.id,
          });
        }
      }
    }
  }

  const attempts: DeliveryNode[] = [...(said.get(channel) ?? [])];
  for (const one of sent) {
    if (silent(one.at)) {
      continue;
    }
    const refused = one.at >= failingFrom ? channel.data.failing : undefined;
    const tries = refused ? channelAttempts : 1;
    let at = one.at;
    for (let attempt = 1; attempt <= tries && at <= end && !silent(at); attempt++) {
      attempts.push({
        at,
        event: one.event === 'schema_change' ? 'SCHEMA_CHANGE' : 'METRIC_ALERT',
        destination: channel.id,
        ok: !refused,
        ...(refused
          ? { statusCode: refused.code, statusText: refused.text }
          : accepted[channel.data.type]),
        durationMs: tookMs(`${one.key}/${attempt}`),
        attempt,
        maxAttempts: channelAttempts,
        metadata: metadataOf(channel, one),
      });
      // The worker waits e^attempt seconds before it tries again, e^10 at the most.
      at += Math.round(Math.exp(Math.min(attempt, 10)) * 1000);
    }
  }
  return kept(attempts, now);
}

/** A channel's health is read from when it was last turned on. */
export const enabledAt = (channel: ChannelNode): number =>
  Math.max(0, ...(quiet.get(channel) ?? []).map(([, to]) => to));

const kept = (attempts: DeliveryNode[], now: Date) =>
  attempts
    .filter(one => one.at >= now.getTime() - deliveryDays * day && one.at <= now.getTime())
    .sort((a, b) => b.at - a.at);

const mailed = new WeakMap<OrganizationNode, DeliveryNode[]>();

/** Records an email a mutation sent, such as the one asking a member to take over. */
export function mail(
  organization: OrganizationNode,
  event: EmailEvent,
  to: string,
  subject: string,
  now: Date,
): void {
  const sent = mailed.get(organization) ?? [];
  const key = `${event}:${organization.id}:${to}:${sent.length}`;
  sent.push({
    at: now.getTime(),
    event,
    destination: to,
    ok: true,
    statusCode: 200,
    statusText: 'OK',
    durationMs: tookMs(key),
    attempt: 1,
    maxAttempts: emailAttempts,
    metadata: {
      subject,
      job_id: jobOf(key),
      hive_request_id: idOf('request', key),
      message_id: idOf('message', key),
    },
  });
  mailed.set(organization, sent);
}

const jobOf = (key: string) => String(1_000_000 + (hash(key, 7) % 9_000_000));

/**
 * Every email the API still holds an attempt for, newest first: the waiting invitations, and the
 * notices that the month's operations were nearly, and then fully, used up.
 */
export function emailDeliveries(
  organization: OrganizationNode,
  owner: Person | undefined,
  now: Date,
): DeliveryNode[] {
  const name = organization.data.slug;
  const attempts: DeliveryNode[] = [...(mailed.get(organization) ?? [])];
  for (const invitation of invitationsOf(organization)) {
    const createdAt = ago(now, invitation.data.sent);
    const key = `organization-invitation:${createdAt}:${invitation.data.email}`;
    const { bounced } = invitation.data;
    attempts.push({
      at: new Date(createdAt).getTime(),
      event: 'ORGANIZATION_INVITATION',
      destination: invitation.data.email,
      ok: !bounced,
      statusCode: bounced ? 422 : 200,
      statusText: bounced
        ? 'You tried to send to a recipient that has been marked as inactive. (error code 406)'
        : 'OK',
      durationMs: tookMs(key),
      attempt: 1,
      // A refusal that cannot change ends the job, so the attempt is its last.
      maxAttempts: bounced ? 1 : emailAttempts,
      metadata: {
        subject: `You have been invited to join ${name}`,
        job_id: jobOf(key),
        hive_request_id: idOf('request', key),
        ...(bounced ? {} : { message_id: idOf('message', key) }),
      },
    });
  }
  const limit = operationsLimit(organization.data);
  if (owner && limit > 0) {
    const notice = (
      event: 'USAGE_RATE_LIMIT_WARNING' | 'USAGE_RATE_LIMIT_EXCEEDED',
      at: number,
      used: number,
    ) => {
      const key = `${event}:${organization.id}:${at}`;
      attempts.push({
        at,
        event,
        destination: owner.email,
        ok: true,
        statusCode: 200,
        statusText: 'OK',
        durationMs: tookMs(key),
        attempt: 1,
        maxAttempts: emailAttempts,
        metadata: {
          subject:
            event === 'USAGE_RATE_LIMIT_WARNING'
              ? `${name} is approaching its rate limit`
              : `GraphQL-Hive operations quota for ${name} exceeded`,
          job_id: jobOf(key),
          message_id: idOf('message', key),
          limit: String(limit),
          current_usage: String(used),
        },
      });
    };
    // The months the kept attempts can fall in.
    for (let back = 0; back <= 3; back++) {
      const month = monthOf(organization.data, now, now.getUTCFullYear(), now.getUTCMonth() - back);
      if (month.warned) {
        notice('USAGE_RATE_LIMIT_WARNING', month.warned.at, month.warned.total);
      }
      if (month.pausedAt != null) {
        notice('USAGE_RATE_LIMIT_EXCEEDED', month.pausedAt, month.total);
      }
    }
  }
  return kept(attempts, now);
}

/** The newest attempt to email an invitation. */
export const invitationDelivery = (
  attempts: readonly DeliveryNode[],
  email: string,
): DeliveryNode | undefined =>
  attempts.find(one => one.event === 'ORGANIZATION_INVITATION' && one.destination === email);

/** A destination's health, as the API reads it from the newest attempts since `since`. */
export function healthOf(attempts: readonly DeliveryNode[], since = 0) {
  const read = attempts.filter(one => one.at >= since);
  const lastSuccess = read.find(one => one.ok);
  const lastFailure = read.find(one => !one.ok);
  const recent = read.slice(0, failureStreak);
  const failing = recent.length >= failureStreak && recent.every(one => !one.ok);
  const iso = (one: DeliveryNode | undefined) => (one ? new Date(one.at).toISOString() : null);
  return {
    status: read.length === 0 ? 'UNKNOWN' : failing ? 'FAILING' : 'HEALTHY',
    lastSuccessAt: iso(lastSuccess),
    lastFailureAt: iso(lastFailure),
    lastStatusCode: lastFailure?.statusCode ?? null,
    lastStatusText: lastFailure?.statusText ?? null,
    // The first failure after the last success.
    failingSince: failing
      ? iso(read.findLast(one => !one.ok && (!lastSuccess || one.at > lastSuccess.at)))
      : null,
  } as const;
}
