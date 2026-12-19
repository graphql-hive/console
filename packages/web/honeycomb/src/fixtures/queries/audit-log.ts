import { graphql } from '../__generated__';
import type { AuditLogQuery } from '../__generated__/graphql';
import type { AuditLogEvent } from '../../components/blocks/audit-log/audit-log-block';
import { auditLogWords as said } from '../audit-log';
import { dayLabel, longDateOf, timeOf } from './format';

/** Whether the viewer may read the audit log at all. Asking for it without that is refused. */
export const AuditLogAccessDocument = graphql(`
  query AuditLogAccess($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      viewerCanExportAuditLogs
    }
  }
`);

/** An organization's latest recorded changes in a period. */
export const AuditLogDocument = graphql(`
  query AuditLog($organizationSlug: String!, $first: Int!, $filter: AuditLogListFilterInput) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      auditLog(first: $first, filter: $filter) {
        pageInfo {
          hasNextPage
        }
        edges {
          node {
            id
            eventTime
            eventType
            ipAddress
            userAgent
            metadata
            user {
              id
              email
            }
            project {
              id
              slug
            }
            target {
              id
              slug
            }
          }
        }
      }
    }
  }
`);

export const ExportAuditLogDocument = graphql(`
  mutation ExportAuditLog($input: ExportOrganizationAuditLogInput!) {
    exportOrganizationAuditLog(input: $input) {
      error {
        message
      }
    }
  }
`);

type Event = NonNullable<AuditLogQuery['organizationBySlug']>['auditLog']['edges'][number]['node'];

const dash = said.none;

/** "ROLE_UPDATED" as "Role updated". */
/** An event type as the log names it: ROLE_DELETED is "Role deleted". */
export const eventName = (type: string) => {
  const words = type
    .toLowerCase()
    .split('_')
    .map(word => said.spelled[word] ?? word);
  return words.join(' ').replace(/^[a-z]/, letter => letter.toUpperCase());
};

// What the API stores with an event that a person can read: its short texts, not ids or JSON.
const told = (metadata: Record<string, unknown>) =>
  Object.entries(metadata).flatMap(([key, value]) =>
    typeof value === 'string' && !key.endsWith('Id') && !value.startsWith('{') ? [value] : [],
  );

const valueOf = (metadata: Record<string, unknown>, start: string) => {
  const found = Object.entries(metadata).find(([key]) => key.startsWith(start))?.[1];
  return typeof found === 'string' ? found : dash;
};

/** The events as the Audit log block lists them, each with the facts its open row shows. */
export const toAuditEvents = (data: AuditLogQuery | undefined, now: Date): AuditLogEvent[] =>
  (data?.organizationBySlug?.auditLog.edges ?? []).map(({ node: event }: { node: Event }) => {
    const metadata = event.metadata as Record<string, unknown>;
    const place = [event.project?.slug, event.target?.slug].filter(Boolean).join(' / ');
    const seconds = new Date(event.eventTime).toISOString().slice(17, 19);
    return {
      id: event.id,
      when: `${dayLabel(event.eventTime, now)} ${timeOf(event.eventTime)}`,
      event: eventName(event.eventType),
      details: [place, ...told(metadata)].filter(Boolean).join(', ') || undefined,
      // Nobody is named for what the identity provider or an access token did.
      who: event.user?.email ?? dash,
      ip: event.ipAddress ?? undefined,
      facts: [
        [
          { label: said.facts.project, value: event.project?.slug ?? dash },
          { label: said.facts.target, value: event.target?.slug ?? dash },
          { label: said.facts.from, value: valueOf(metadata, 'previous') },
          { label: said.facts.to, value: valueOf(metadata, 'new') },
        ],
        [
          {
            label: said.facts.time,
            value: said.facts.fullTime(
              longDateOf(event.eventTime),
              timeOf(event.eventTime),
              seconds,
            ),
          },
          { label: said.facts.eventType, value: event.eventType, kind: 'code' },
          { label: said.facts.eventId, value: event.id, kind: 'code' },
          { label: said.facts.browser, value: event.userAgent ?? dash },
        ],
      ],
    };
  });
