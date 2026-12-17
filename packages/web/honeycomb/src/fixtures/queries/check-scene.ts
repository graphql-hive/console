import type { SdlMessage } from '@graphql-hive/apiary/components';
import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { SchemaCheckQuery } from '../__generated__/graphql';
import type { FileChange } from '../../components/blocks/history/file-changes';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { SchemaChange } from '../../components/data/schema-changes/schema-changes';
import type { CheckGraph } from '../../components/navigation/check-graph-menu/check-graph-menu';
import type { CheckChangeGroup, CheckFindings, CheckScene } from '../schema-checks';
import { contextOf, type SchemaChecksTarget } from './checks';
import { dayLabel, timeAgo, timeOf } from './format';
import {
  byKind,
  capital,
  coordinateOf,
  dedent,
  firstName,
  kindCount,
  kindWords,
  numberWord,
  sourcesOf,
  toFileChanges,
} from './schema-changes';
import { plural, shortId } from './schema-history';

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
  failed: { tone: 'danger', label: 'Failed' },
  approved: { tone: 'info', label: 'Approved' },
  passed: { tone: 'success', label: 'Passed' },
} as const;

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const breakingWords = (count: number) =>
  `${numberWord(count)} breaking ${count === 1 ? 'change' : 'changes'}`;

function toBreaking(change: Breaking, days: number, seenIn: string): SchemaChange {
  const coordinate = coordinateOf(change.path);
  const what = kindWords(change.kind);
  const approver = change.approval?.approvedBy?.displayName;
  if (approver) {
    return { coordinate, change: what, usage: `approved by ${firstName(approver)}` };
  }
  const operations = change.usageStatistics?.topAffectedOperations ?? [];
  const clients = change.usageStatistics?.topAffectedClients ?? [];
  const deployments = (change.affectedAppDeployments?.edges ?? []).map(edge => edge.node);
  if (change.isSafeBasedOnUsage || operations.length === 0) {
    return {
      coordinate,
      change: what,
      usage: 'no usage',
      details: {
        why: `No operation used this in the last ${days} days, so the change breaks nothing that is live.`,
      },
    };
  }
  const requests = operations.reduce((sum, operation) => sum + operation.count, 0);
  const most = Math.max(...deployments.map(one => one.totalAffectedOperations), 1);
  return {
    coordinate,
    change: what,
    usage: `${compact.format(requests)} requests`,
    usageTone: 'danger',
    details: {
      why: `${capital(numberWord(operations.length))} ${
        operations.length === 1 ? 'operation' : 'operations'
      } from ${plural(clients.length, 'client')} used this in the last ${days} days. ${
        operations.length === 1 ? 'It' : 'They'
      } will fail once the change is live.`,
      operations: operations.map(operation => ({
        hash: operation.hash.slice(0, 4),
        name: operation.name,
        seenIn,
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
              label: `${one.name} ${one.version}`,
              value: plural(one.totalAffectedOperations, 'operation'),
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
    ? plural(errors, 'composition error')
    : unapproved > 0
      ? plural(unapproved, 'unapproved breaking change')
      : approved
        ? plural(found.breaking.length, 'approved breaking change')
        : found.breaking.length + found.safe.length === 0
          ? 'No changes'
          : plural(found.breaking.length + found.safe.length, 'safe change');

/** The coordinate a policy message is about, read from the names it quotes. */
const policyCoordinate = (message: string, line: number | undefined) => {
  const names = [...message.matchAll(/"(\w+)"/g)].map(match => match[1]!);
  return names.length > 0 ? names.reverse().join('.') : `line ${line ?? 1}`;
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
    ? `Failed. The ${monolith ? 'schema' : 'supergraph'} doesn’t compose.`
    : failed
      ? unapproved > 0
        ? `Failed. ${capital(breakingWords(unapproved))} would reach live clients.`
        : `Failed. ${capital(plural(policyErrors.length, 'policy error'))} to fix.`
      : approved
        ? `Approved. ${approver} accepted ${breakingWords(accepted)}.`
        : total === 0
          ? 'Passed. Nothing changed.'
          : total === 1
            ? 'Passed. The one change is safe.'
            : `Passed. ${total === 2 ? 'Both' : `All ${numberWord(total)}`} changes are safe.`;
  const others = failed || approved ? safe.length : 0;
  const lede = [
    `${author} checked the ${monolith ? 'schema' : `${subgraph} subgraph`} ${timeAgo(check.createdAt, now)}${
      compared && composed ? ` against version ${compared}` : ''
    }.`,
    !composed
      ? 'Changes can’t be compared until it composes.'
      : others > 0
        ? `${capital(numberWord(others))} other ${others === 1 ? 'change is' : 'changes are'} safe.`
        : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const unused = breaking.filter(change => change.isSafeBasedOnUsage).length;
  const policyCount = warnings.length + policyErrors.length;
  const failedContracts = contracts.filter(contract => !contract.isSuccess);
  const stats: StatGroupEntry[] = [
    {
      label: 'Breaking changes',
      value: String(breaking.length),
      change:
        breaking.length === 0
          ? 'none'
          : approved
            ? `${accepted} approved`
            : `${unapproved} unapproved`,
      caption:
        approved && approver
          ? `by ${approver}`
          : unused > 0
            ? `${unused} ${unused === 1 ? 'has' : 'have'} no usage`
            : undefined,
    },
    {
      label: 'Safe changes',
      value: String(safe.length),
      change: safe.length === 0 ? 'none' : plural(kindCount(safe), 'kind'),
    },
    {
      label: 'Policy',
      value: String(policyCount),
      change:
        policyCount === 0
          ? 'no messages'
          : warnings.length > 0
            ? plural(warnings.length, 'warning')
            : plural(policyErrors.length, 'error'),
      caption:
        policyCount === 0
          ? undefined
          : warnings.length > 0 && policyErrors.length > 0
            ? plural(policyErrors.length, 'error')
            : policyErrors.length === 0
              ? 'no errors'
              : undefined,
    },
    ...(contracts.length > 0
      ? [
          {
            label: 'Contracts',
            value: String(contracts.length),
            change:
              failedContracts.length === 0 ? 'all passed' : `${failedContracts.length} failed`,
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
            label: 'Breaking changes',
            count: breaking.length,
            meta: usage.isEnabled ? `usage from the last ${days} days` : undefined,
            panel: unapproved > 0,
            changes: breakingRows,
            open: unapproved > 0 && firstUsed ? [firstUsed.coordinate] : undefined,
          },
        ]
      : []),
    ...(safe.length > 0
      ? [{ label: 'Safe changes', count: safe.length, changes: byKind(safe) }]
      : []),
    ...(policyCount > 0
      ? [
          {
            label: policyErrors.length > 0 ? 'Policy errors and warnings' : 'Policy warnings',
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
        ? { tone: 'info' as const, label: 'Approved' }
        : change.isSafeBasedOnUsage
          ? { tone: 'success' as const, label: 'No usage' }
          : { tone: 'danger' as const, label: 'Breaking' },
      usage: breakingRows[index]?.usageTone === 'danger' ? breakingRows[index]?.usage : undefined,
    })),
    ...toFileChanges(safe),
  ];

  const graph = (name: string, reason: string, result: CheckGraph['result']): CheckGraph => ({
    id: name,
    name: name === 'default' ? 'Default graph' : name,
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
                    label: 'Breaking changes',
                    count: theirs.breaking.length,
                    panel: contract.unapprovedBreakingSchemaChangeCount > 0,
                    changes: theirs.breaking.map(change => ({
                      coordinate: coordinateOf(change.path),
                      change: kindWords(change.kind),
                      usage: change.isSafeBasedOnUsage ? 'no usage' : undefined,
                    })),
                  },
                ]
              : []),
            ...(theirs.safe.length > 0
              ? [{ label: 'Safe changes', count: theirs.safe.length, changes: byKind(theirs.safe) }]
              : []),
          ],
          fileChanges: [
            ...theirs.breaking.map(change => ({
              coordinate: coordinateOf(change.path),
              status: { tone: 'danger' as const, label: 'Breaking' },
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
    { label: 'Result', value: results[outcome].label, kind: 'status', tone: results[outcome].tone },
    ...(monolith ? [] : [{ label: 'Subgraph', value: subgraph, kind: 'label' } as FactEntry]),
    { label: 'Author', value: author },
    ...(context ? [{ label: 'PR or branch', value: context }] : []),
    ...(check.meta?.commit
      ? [{ label: 'Commit', value: check.meta.commit, kind: 'code' } as FactEntry]
      : []),
    ...(compared ? [{ label: 'Compared with', value: compared, kind: 'code' } as FactEntry] : []),
    { label: 'Checked', value: when },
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
            title: `Approve ${breakingWords(unapproved)}?`,
            description: `This check will pass.${
              context
                ? ` Later checks on ${context} will also pass with ${
                    unapproved === 1 ? 'this change' : 'these changes'
                  }.`
                : ''
            }`,
            done: 'Check approved',
            approved: `Approved. You accepted ${breakingWords(unapproved)}.`,
          }
        : undefined,
    approval:
      approved && approver
        ? {
            comment:
              check.__typename === 'SuccessfulSchemaCheck' && check.approvalComment
                ? `“${check.approvalComment}”`
                : undefined,
            by: context ? `${approver}, for this check and later checks on ${context}` : approver,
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
    message:
      composed && total + policyCount === 0
        ? `This schema matches the one in ${target.slug}.`
        : undefined,
    errors: errors.length > 0 ? errors : undefined,
    facts,
    contracts:
      contracts.length > 0
        ? contracts.map(contract => ({
            label: contract.contractName,
            value: contract.isSuccess
              ? 'Passed'
              : plural(contract.unapprovedBreakingSchemaChangeCount, 'breaking change'),
            kind: 'status',
            tone: contract.isSuccess ? 'success' : 'danger',
          }))
        : undefined,
    rule:
      !composed || total === 0
        ? undefined
        : usage.isEnabled
          ? `Requests to ${seenIn} in the ${days} days before the check. A breaking change is safe when nothing used what it changes.`
          : 'The usage rule is off, so every breaking change fails the check.',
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
