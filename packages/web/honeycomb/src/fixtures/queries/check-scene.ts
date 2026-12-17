import type { SdlMessage } from '@graphql-hive/apiary/components';
import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { SchemaCheckQuery } from '../__generated__/graphql';
import type { FileChange } from '../../components/blocks/history/file-changes';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { SchemaChange } from '../../components/data/schema-changes/schema-changes';
import type { CheckGraph } from '../../components/navigation/check-graph-menu/check-graph-menu';
import {
  checkWords as words,
  type CheckChangeGroup,
  type CheckFindings,
  type CheckScene,
} from '../schema-checks';
import { contextOf, type SchemaChecksTarget } from './checks';
import { dayLabel, timeAgo, timeOf } from './format';
import {
  byKind,
  coordinateOf,
  dedent,
  firstName,
  kindCount,
  kindWords,
  sourcesOf,
  toFileChanges,
} from './schema-changes';
import { shortId } from './schema-history';

type Target = NonNullable<SchemaCheckQuery['target']>;
type Check = NonNullable<Target['schemaCheck']>;
type Breaking = NonNullable<Check['breakingSchemaChanges']>['edges'][number]['node'];
type Sides = { before: string; after: string };

/** A check of nectar's, as the Check page draws one. */
export type LiveCheck = {
  /** The check's whole id, for what is sent. */
  checkId: string;
  scene: CheckScene;
  monolith: boolean;
  /** The version the check compared with, as the diff titles name it. */
  compared?: string;
  sdl: { subgraph: Sides; api: Sides; supergraph: Sides };
  /** Policy messages under the lines of the checked schema they are about. */
  messages: SdlMessage[];
  /** Whether the viewer may approve it. */
  canApprove: boolean;
};

const results = {
  failed: { tone: 'danger', label: words.results.failed },
  approved: { tone: 'info', label: words.results.approved },
  passed: { tone: 'success', label: words.results.passed },
} as const;

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

function toBreaking(change: Breaking, days: number, seenIn: string): SchemaChange {
  const coordinate = coordinateOf(change.path);
  const what = kindWords(change.kind);
  const approver = change.approval?.approvedBy?.displayName;
  if (approver) {
    return { coordinate, change: what, usage: words.usage.approvedBy(firstName(approver)) };
  }
  const operations = change.usageStatistics?.topAffectedOperations ?? [];
  const clients = change.usageStatistics?.topAffectedClients ?? [];
  const deployments = (change.affectedAppDeployments?.edges ?? []).map(edge => edge.node);
  if (change.isSafeBasedOnUsage || operations.length === 0) {
    return {
      coordinate,
      change: what,
      usage: words.usage.none,
      details: { why: words.usage.unused(days) },
    };
  }
  const requests = operations.reduce((sum, operation) => sum + operation.count, 0);
  const most = Math.max(...deployments.map(one => one.totalAffectedOperations), 1);
  return {
    coordinate,
    change: what,
    usage: words.usage.requests(compact.format(requests)),
    usageTone: 'danger',
    details: {
      why: words.usage.used(operations.length, clients.length, days),
      operations: operations.map(operation => ({
        hash: operation.hash.slice(0, 4),
        name: operation.name,
        // Without the targets it was seen in, the ones the rule looks at.
        seenIn: (operation.affectedTargets ?? []).map(one => one.target.slug).join(', ') || seenIn,
        requests: operation.countFormatted,
        share: operation.percentageFormatted,
      })),
      clients: clients.map(client => ({
        label: client.name,
        value: client.percentageFormatted,
        share: client.percentage / 100,
      })),
      deployments:
        deployments.length > 0
          ? deployments.map(one => ({
              label: words.usage.deployment(one.name, one.version),
              value: words.usage.operations(one.totalAffectedOperations),
              share: one.totalAffectedOperations / most,
            }))
          : undefined,
    },
  };
}

type Found = {
  breaking: readonly { isSafeBasedOnUsage: boolean; kind: string; path?: string[] | null }[];
  safe: readonly { kind: string; path?: string[] | null; severityLevel: string }[];
};

const reasonOf = (found: Found, unapproved: number, approved: boolean, errors: number) =>
  errors > 0
    ? words.reasons.errors(errors)
    : unapproved > 0
      ? words.reasons.unapproved(unapproved)
      : approved
        ? words.reasons.approved(found.breaking.length)
        : found.breaking.length + found.safe.length === 0
          ? words.reasons.none
          : words.reasons.safe(found.breaking.length + found.safe.length);

/** The coordinate a policy message is about, read from the names it quotes. */
const policyCoordinate = (message: string, line: number | undefined) => {
  const names = [...message.matchAll(/"(\w+)"/g)].map(match => match[1]!);
  return names.length > 0 ? names.reverse().join('.') : words.line(line ?? 1);
};

/** A check of a target as the Check page's scene, with the SDL its tabs compare. */
export function toLiveCheck(target: Target | null | undefined, now: Date): LiveCheck | undefined {
  const check = target?.schemaCheck;
  if (!target || !check) {
    return undefined;
  }
  const monolith = target.project.type === 'SINGLE';
  const usage = target.conditionalBreakingChangeConfiguration;
  const days = usage.period;
  const seenIn = (usage.targets ?? []).map(one => one.slug).join(', ') || target.slug;
  const id = shortId(check.id);
  const context = contextOf(check);
  const author = firstName(check.meta?.author);
  const compared = check.schemaVersion ? shortId(check.schemaVersion.id) : undefined;
  const subgraph = check.serviceName ?? 'schema';

  const breaking = (check.breakingSchemaChanges?.edges ?? []).map(edge => edge.node);
  const safe = (check.safeSchemaChanges?.edges ?? []).map(edge => edge.node);
  const warnings = (check.schemaPolicyWarnings?.edges ?? []).map(edge => edge.node);
  const policyErrors = (check.schemaPolicyErrors?.edges ?? []).map(edge => edge.node);
  const contracts = (check.contractChecks?.edges ?? []).map(edge => edge.node);
  const errors =
    check.__typename === 'FailedSchemaCheck'
      ? (check.compositionErrors?.edges ?? []).map(edge => ({ message: edge.node.message }))
      : [];
  const composed = !check.hasSchemaCompositionErrors;
  const failed = check.__typename === 'FailedSchemaCheck';
  const approved = check.__typename === 'SuccessfulSchemaCheck' && check.isApproved;
  const approver =
    check.__typename === 'SuccessfulSchemaCheck'
      ? firstName(check.approvedBy?.displayName)
      : undefined;
  const unapproved = check.unapprovedBreakingSchemaChangeCount;
  const total = breaking.length + safe.length;
  // A breaking change nothing uses needs no approval.
  const accepted = breaking.filter(change => !change.isSafeBasedOnUsage).length || breaking.length;
  const changed = total > 0 || !composed;
  const outcome = failed ? 'failed' : approved ? 'approved' : 'passed';

  const title = !composed
    ? words.titles.didnt(monolith)
    : failed
      ? unapproved > 0
        ? words.titles.breaking(unapproved)
        : words.titles.policy(policyErrors.length)
      : approved
        ? words.titles.approved(approver, accepted)
        : words.titles.passed(total);
  const others = failed || approved ? safe.length : 0;
  const lede = [
    words.ledes.checked(
      author,
      monolith,
      subgraph,
      timeAgo(check.createdAt, now),
      composed ? compared : undefined,
    ),
    !composed ? words.ledes.cantCompare : others > 0 ? words.ledes.others(others) : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const unused = breaking.filter(change => change.isSafeBasedOnUsage).length;
  const policyCount = warnings.length + policyErrors.length;
  const failedContracts = contracts.filter(contract => !contract.isSuccess);
  const stats: StatGroupEntry[] = [
    {
      label: words.stats.breaking,
      value: String(breaking.length),
      change:
        breaking.length === 0
          ? words.stats.none
          : approved
            ? words.stats.approved(accepted)
            : words.stats.unapproved(unapproved),
      caption:
        approved && approver
          ? words.stats.by(approver)
          : unused > 0
            ? words.stats.unused(unused)
            : undefined,
    },
    {
      label: words.stats.safe,
      value: String(safe.length),
      change: safe.length === 0 ? words.stats.none : words.stats.kinds(kindCount(safe)),
    },
    {
      label: words.stats.policy,
      value: String(policyCount),
      change:
        policyCount === 0
          ? words.stats.noMessages
          : warnings.length > 0
            ? words.stats.warnings(warnings.length)
            : words.stats.errors(policyErrors.length),
      caption:
        policyCount === 0
          ? undefined
          : warnings.length > 0 && policyErrors.length > 0
            ? words.stats.errors(policyErrors.length)
            : policyErrors.length === 0
              ? words.stats.noErrors
              : undefined,
    },
    ...(contracts.length > 0
      ? [
          {
            label: words.stats.contracts,
            value: String(contracts.length),
            change:
              failedContracts.length === 0
                ? words.stats.allPassed
                : words.stats.failed(failedContracts.length),
            caption: failedContracts.map(contract => contract.contractName).join(', ') || undefined,
          },
        ]
      : []),
  ];

  const breakingRows = breaking.map(change => toBreaking(change, days, seenIn));
  const firstUsed = breakingRows.find(row => row.usageTone === 'danger');
  const groups: CheckChangeGroup[] = [
    ...(breaking.length > 0
      ? [
          {
            label: words.stats.breaking,
            count: breaking.length,
            meta: usage.isEnabled ? words.usage.window(days) : undefined,
            panel: unapproved > 0,
            changes: breakingRows,
            open: unapproved > 0 && firstUsed ? [firstUsed.coordinate] : undefined,
          },
        ]
      : []),
    ...(safe.length > 0
      ? [{ label: words.stats.safe, count: safe.length, changes: byKind(safe) }]
      : []),
    ...(policyCount > 0
      ? [
          {
            label: words.groups.policy(policyErrors.length > 0),
            count: policyCount,
            changes: [...policyErrors, ...warnings].map(message => ({
              coordinate: policyCoordinate(message.message, message.start?.line),
              change: message.message,
              usage: message.ruleId ?? undefined,
            })),
          },
        ]
      : []),
  ];

  const fileChanges: FileChange[] = [
    ...breaking.map((change, index) => ({
      coordinate: coordinateOf(change.path),
      status: change.approval?.approvedBy
        ? { tone: 'info' as const, label: words.fileStatuses.approved }
        : change.isSafeBasedOnUsage
          ? { tone: 'success' as const, label: words.fileStatuses.unused }
          : { tone: 'danger' as const, label: words.fileStatuses.breaking },
      usage: breakingRows[index]?.usageTone === 'danger' ? breakingRows[index]?.usage : undefined,
    })),
    ...toFileChanges(safe),
  ];

  const graph = (name: string, reason: string, result: CheckGraph['result']): CheckGraph => ({
    id: name,
    name: name === 'default' ? words.defaultGraph : name,
    reason,
    result,
  });
  const contractFindings: Record<string, CheckFindings> = Object.fromEntries(
    contracts.map(contract => {
      const theirs = {
        breaking: (contract.breakingSchemaChanges?.edges ?? []).map(edge => edge.node),
        safe: (contract.safeSchemaChanges?.edges ?? []).map(edge => edge.node),
      };
      return [
        contract.contractName,
        {
          groups: [
            ...(theirs.breaking.length > 0
              ? [
                  {
                    label: words.stats.breaking,
                    count: theirs.breaking.length,
                    panel: contract.unapprovedBreakingSchemaChangeCount > 0,
                    changes: theirs.breaking.map(change => ({
                      coordinate: coordinateOf(change.path),
                      change: kindWords(change.kind),
                      usage: change.isSafeBasedOnUsage ? words.usage.none : undefined,
                    })),
                  },
                ]
              : []),
            ...(theirs.safe.length > 0
              ? [
                  {
                    label: words.stats.safe,
                    count: theirs.safe.length,
                    changes: byKind(theirs.safe),
                  },
                ]
              : []),
          ],
          fileChanges: [
            ...theirs.breaking.map(change => ({
              coordinate: coordinateOf(change.path),
              status: { tone: 'danger' as const, label: words.fileStatuses.breaking },
            })),
            ...toFileChanges(theirs.safe),
          ],
        } satisfies CheckFindings,
      ];
    }),
  );
  const contractReason = (contract: (typeof contracts)[number]) =>
    reasonOf(
      {
        breaking: (contract.breakingSchemaChanges?.edges ?? []).map(edge => edge.node),
        safe: (contract.safeSchemaChanges?.edges ?? []).map(edge => edge.node),
      },
      contract.unapprovedBreakingSchemaChangeCount,
      false,
      contract.schemaCompositionErrors?.edges.length ?? 0,
    );

  const when = `${dayLabel(check.createdAt, now)} ${timeOf(check.createdAt)}`;
  const facts: FactEntry[] = [
    {
      label: words.facts.result,
      value: results[outcome].label,
      kind: 'status',
      tone: results[outcome].tone,
    },
    ...(monolith
      ? []
      : [{ label: words.facts.subgraph, value: subgraph, kind: 'label' } as FactEntry]),
    { label: words.facts.author, value: author },
    ...(context ? [{ label: words.facts.context, value: context }] : []),
    ...(check.meta?.commit
      ? [{ label: words.facts.commit, value: check.meta.commit, kind: 'code' } as FactEntry]
      : []),
    ...(compared
      ? [{ label: words.facts.compared, value: compared, kind: 'code' } as FactEntry]
      : []),
    { label: words.facts.checked, value: when },
  ];

  const before = sourcesOf(check.schemaVersion?.schemas);
  const own = dedent(check.schemaSDL);
  const api = dedent(check.compositeSchemaSDL);
  const supergraph = dedent(check.supergraphSDL);

  const scene: CheckScene = {
    id,
    head: { title, lede },
    outcome,
    subgraph,
    context: context ?? '',
    composed,
    changed,
    approve:
      failed && composed && unapproved > 0 && check.canBeApproved
        ? {
            title: words.approve.title(unapproved),
            description: words.approve.description(unapproved, context),
            done: words.approve.done,
            approved: words.approve.approved(unapproved),
          }
        : undefined,
    approval:
      approved && approver
        ? {
            comment:
              check.__typename === 'SuccessfulSchemaCheck' && check.approvalComment
                ? words.approval.comment(check.approvalComment)
                : undefined,
            by: words.approval.by(approver, context),
          }
        : undefined,
    graphs: {
      defaultGraph: graph(
        'default',
        reasonOf(
          { breaking, safe },
          unapproved,
          approved,
          composed ? 0 : Math.max(errors.length, 1),
        ),
        results[outcome],
      ),
      contracts: contracts.map(contract =>
        graph(
          contract.contractName,
          contractReason(contract),
          contract.isSuccess ? results.passed : results.failed,
        ),
      ),
    },
    stats: composed && total + policyCount > 0 ? stats : undefined,
    groups: composed ? groups : [],
    message: composed && total + policyCount === 0 ? words.matches(target.slug) : undefined,
    errors: errors.length > 0 ? errors : undefined,
    facts,
    contracts:
      contracts.length > 0
        ? contracts.map(contract => ({
            label: contract.contractName,
            value: contract.isSuccess
              ? words.results.passed
              : words.contractBreaking(contract.unapprovedBreakingSchemaChangeCount),
            kind: 'status',
            tone: contract.isSuccess ? 'success' : 'danger',
          }))
        : undefined,
    rule:
      !composed || total === 0
        ? undefined
        : usage.isEnabled
          ? words.rules.usage(seenIn, days)
          : words.rules.off,
    fileChanges: composed ? fileChanges : [],
    policy: [...policyErrors, ...warnings].map(message => ({
      coordinate: policyCoordinate(message.message, message.start?.line),
      text: message.message,
      rule: message.ruleId ?? '',
    })),
    contractFindings: contracts.length > 0 ? contractFindings : undefined,
  };

  return {
    checkId: check.id,
    scene,
    monolith,
    compared,
    sdl: {
      subgraph: { before: before[subgraph] ?? own, after: own },
      api: { before: dedent(check.schemaVersion?.sdl) || api, after: api },
      supergraph: {
        before: dedent(check.schemaVersion?.supergraph) || supergraph,
        after: supergraph,
      },
    },
    messages: [
      ...policyErrors.map(message => ({ ...message, tone: 'danger' as const })),
      ...warnings.map(message => ({ ...message, tone: 'warning' as const })),
    ].map(message => ({
      line: message.start?.line ?? 1,
      tone: message.tone,
      text: message.message,
      code: message.ruleId ?? undefined,
    })),
    canApprove: check.__typename === 'FailedSchemaCheck' && check.canBeApprovedByViewer,
  };
}

type Listed = SchemaChecksTarget['schemaChecks']['edges'][number]['node'];

const scenes: Record<string, (check: Listed) => boolean> = {
  failed: check =>
    check.__typename === 'FailedSchemaCheck' &&
    !check.hasSchemaCompositionErrors &&
    check.unapprovedBreakingSchemaChangeCount > 0,
  passed: check =>
    check.__typename === 'SuccessfulSchemaCheck' &&
    !check.isApproved &&
    (check.schemaChanges?.edges.length ?? 0) > 0,
  approved: check => check.__typename === 'SuccessfulSchemaCheck' && check.isApproved,
  'composition failed': check => check.hasSchemaCompositionErrors,
  'no changes': check =>
    check.__typename === 'SuccessfulSchemaCheck' && (check.schemaChanges?.edges.length ?? 0) === 0,
};

/** The newest check of a target that is in the state a scene of the Check page shows. */
export const checkIdFor = (target: SchemaChecksTarget | null | undefined, scene: string) =>
  (target?.schemaChecks.edges ?? []).find(edge => (scenes[scene] ?? scenes.failed!)(edge.node))
    ?.node.id;
