import type { SchemaProposalQuery, SchemaProposalsQuery } from '../__generated__/graphql';
import type { FileChange } from '../../components/blocks/history/file-changes';
import type { ProposalCheckRow } from '../../components/blocks/proposals/proposal-checks';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { ProposalScene, ProposalStage, ProposalThreadData } from '../proposals';
import { dateOf, timeAgo } from './format';
import { stageOf } from './proposals';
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
import { changesInWords, plural, shortId, whenOf } from './schema-history';

type Proposal = NonNullable<SchemaProposalQuery['schemaProposal']>;
type Sides = { before: string; after: string };

export type LiveThread = ProposalThreadData & {
  /** The subgraph the thread's line is in. */
  subgraph?: string;
};

/** A proposal of nectar's, as the Proposal page draws one. */
export type LiveProposal = {
  /** The proposal's whole id, for what is sent. */
  proposalId: string;
  scene: ProposalScene;
  stats: StatGroupEntry[];
  /** Oldest first. */
  threads: LiveThread[];
  checks: ProposalCheckRow[];
  /** Each changed subgraph's SDL in the target and as proposed, by its name. */
  sdl: Record<string, Sides>;
  supergraph: Sides;
  /** The subgraphs the proposal leaves as they are, with the SDL they have. */
  unchanged: Record<string, string>;
  fileChanges: FileChange[];
};

/** The stage the API calls what a page stage is. Only Hive sets Implemented. */
export const apiStage = {
  draft: 'DRAFT',
  review: 'OPEN',
  awaiting: 'APPROVED',
  implemented: 'IMPLEMENTED',
  canceled: 'CLOSED',
} as const satisfies Record<ProposalStage, keyof typeof stageOf>;

/** A proposal as the Proposal page's scene, with its threads, checks and the SDL its tabs compare. */
export function toLiveProposal(
  proposal: Proposal | null | undefined,
  now: Date,
): LiveProposal | undefined {
  if (!proposal) {
    return undefined;
  }
  const stage = stageOf[proposal.stage];
  const author = firstName(proposal.author);
  const checks = (proposal.checks?.edges ?? []).map(edge => edge.node);
  const reviews = (proposal.reviews?.edges ?? []).map(edge => edge.node);
  const composes = proposal.compositionStatus !== 'ERROR';

  const changes = checks.flatMap(check =>
    (check.schemaChanges?.edges ?? []).map(edge => edge.node),
  );
  const breaking = changes.filter(change => change.severityLevel === 'BREAKING');
  const dangerous = changes.filter(change => change.severityLevel === 'DANGEROUS');
  const safe = changes.filter(change => change.severityLevel === 'SAFE');
  const found = [
    ...new Set(
      checks.flatMap(check =>
        check.__typename === 'FailedSchemaCheck'
          ? (check.compositionErrors?.edges ?? []).map(edge => edge.node.message)
          : [],
      ),
    ),
  ];
  const errors = (
    found.length > 0
      ? found
      : !composes && proposal.compositionStatusReason
        ? [proposal.compositionStatusReason]
        : []
  ).map(message => ({ message }));

  const base = checks.find(check => check.schemaVersion)?.schemaVersion;
  const before = sourcesOf(base?.schemas);
  const commits = Object.fromEntries(
    (base?.schemas.edges ?? []).map(({ node }) => [
      node.__typename === 'CompositeSchema' ? (node.service ?? 'schema') : 'schema',
      shortId(node.commit),
    ]),
  );
  const names = checks.map(check => check.serviceName ?? 'schema');
  const sdl = Object.fromEntries(
    checks.map(check => {
      const name = check.serviceName ?? 'schema';
      const after = dedent(check.schemaSDL);
      return [name, { before: before[name] ?? '', after }];
    }),
  );
  const unchanged = Object.fromEntries(
    Object.entries(before).filter(([name]) => !names.includes(name)),
  );
  const baseSupergraph = dedent(base?.supergraph);
  const proposed = dedent(proposal.rebasedSupergraphSDL) || baseSupergraph;

  const edited = proposal.updatedAt !== proposal.createdAt;
  const decided = [...reviews].reverse().find(review => review.stageTransition === proposal.stage);
  const whose = decided ? firstName(decided.author) : author;
  const did = `${author} proposed this on ${dateOf(proposal.createdAt)}${
    edited ? ` and edited it ${timeAgo(proposal.updatedAt, now)}` : ''
  }.`;
  const lede =
    stage === 'draft'
      ? `${author} started this draft on ${dateOf(proposal.createdAt)}. Mark it ready for review when you want other people to look.`
      : stage === 'awaiting'
        ? `${whose} approved this on ${dateOf(proposal.updatedAt)}. Hive marks it implemented when this target’s schema contains every change.`
        : stage === 'implemented'
          ? `Hive found every change in this target’s schema on ${dateOf(proposal.updatedAt)}. The proposal is closed and can’t be edited.`
          : stage === 'canceled'
            ? `${whose} canceled this on ${dateOf(proposal.updatedAt)}. Reopen it to pick the work up again.`
            : composes
              ? `${did} It composes${
                  changes.length === 0
                    ? '.'
                    : breaking.length === 0
                      ? `, and ${
                          changes.length === 1
                            ? 'the one change is'
                            : changes.length === 2
                              ? 'both changes are'
                              : `all ${numberWord(changes.length)} changes are`
                        } safe.`
                      : `, with ${numberWord(breaking.length)} breaking ${
                          breaking.length === 1 ? 'change' : 'changes'
                        }.`
                }`
              : `${did} ${names.join(' and ')} no longer ${
                  names.length === 1 ? 'composes' : 'compose'
                } with the rest.`;

  const ran = checks.length;
  const failed = checks.filter(check => check.__typename === 'FailedSchemaCheck').length;
  const checksLine =
    ran === 0
      ? 'No checks have run on this proposal yet.'
      : `${capital(numberWord(ran))} ${ran === 1 ? 'check' : 'checks'} ran on the latest edit${
          ran > 1 ? ', one for each changed subgraph' : ''
        }. ${
          failed === 0
            ? ran === 1
              ? 'It passed.'
              : ran === 2
                ? 'Both passed.'
                : 'All passed.'
            : ran === 1
              ? 'It failed.'
              : failed === ran
                ? `${ran === 2 ? 'Both' : 'All'} failed.`
                : `${capital(numberWord(failed))} failed.`
        }`;

  const count = (list: readonly { kind: string }[]) => ({
    value: String(list.length),
    caption: list.length === 0 ? 'none' : plural(kindCount(list), 'kind'),
  });
  const inUse = breaking.filter(change => !change.isSafeBasedOnUsage).length;
  const total = Object.keys(before).length;
  const scene: ProposalScene = {
    id: proposal.id,
    title: proposal.title,
    stage,
    lede,
    description: proposal.description,
    composes,
    errors: errors.length > 0 ? errors : undefined,
    breaking:
      breaking.length > 0
        ? [String(breaking.length), inUse > 0 ? `${inUse} in use` : 'no usage']
        : undefined,
    safe: [String(safe.length), count(safe).caption],
    groups: [
      ...(breaking.length > 0
        ? [
            {
              label: 'Breaking changes',
              count: breaking.length,
              changes: breaking.map(change => ({
                coordinate: coordinateOf(change.path),
                change: kindWords(change.kind),
                usage: change.isSafeBasedOnUsage ? 'no usage' : undefined,
              })),
            },
          ]
        : []),
      ...(dangerous.length > 0
        ? [
            {
              label: 'Dangerous changes',
              count: dangerous.length,
              changes: dangerous.map(change => ({
                coordinate: coordinateOf(change.path),
                change: kindWords(change.kind),
              })),
            },
          ]
        : []),
      ...(safe.length > 0
        ? [{ label: 'Safe changes', count: safe.length, changes: byKind(safe) }]
        : []),
    ],
    subgraphs: checks
      .filter(check => check.serviceName)
      .map(check => {
        const name = check.serviceName!;
        const theirs = check.schemaChanges?.edges.length ?? 0;
        return {
          name,
          change:
            before[name] === undefined && base
              ? { tone: 'success', label: 'Added' }
              : { tone: 'info', label: 'Updated' },
          version: commits[name] ? `${commits[name]} → proposed` : 'proposed',
          changes: check.hasSchemaCompositionErrors ? 'doesn’t compose' : plural(theirs, 'change'),
        };
      }),
    subgraphsNote: `${plural(Object.keys(unchanged).length, 'subgraph')} didn’t change.`,
    author,
    proposed: dateOf(proposal.createdAt),
    edited: whenOf(proposal.updatedAt, now),
    compared: base ? shortId(base.id) : '',
    checks: checksLine,
    thread: 'pronouns',
  };

  return {
    proposalId: proposal.id,
    scene,
    stats: [
      {
        label: 'Breaking changes',
        value: String(breaking.length),
        caption: scene.breaking?.[1] ?? 'none',
      },
      { label: 'Dangerous changes', ...count(dangerous) },
      { label: 'Safe changes', ...count(safe) },
      ...(checks.some(check => check.serviceName)
        ? [{ label: 'Subgraphs', value: String(names.length), caption: `of ${total}` }]
        : []),
    ],
    threads: reviews
      .filter(review => (review.comments?.edges?.length ?? 0) > 0)
      .map(review => ({
        id: review.id,
        coordinate: review.schemaCoordinate ?? 'Whole proposal',
        subgraph: review.serviceName || undefined,
        comments: (review.comments?.edges ?? []).map(({ node }) => ({
          id: node.id,
          author: node.author,
          time: timeAgo(node.createdAt, now),
          body: node.body,
        })),
      })),
    checks: checks.map(check => {
      const theirs = (check.schemaChanges?.edges ?? []).map(edge => edge.node);
      const broken =
        check.__typename === 'FailedSchemaCheck' ? (check.compositionErrors?.edges.length ?? 0) : 0;
      return {
        id: check.id,
        subgraph: check.serviceName ?? undefined,
        result:
          check.__typename === 'FailedSchemaCheck'
            ? { tone: 'danger', label: 'Failed' }
            : { tone: 'success', label: 'Passed' },
        check: `${shortId(check.id)} · ${whenOf(check.createdAt, now)}`,
        found: check.hasSchemaCompositionErrors
          ? `Composition failed, ${plural(Math.max(broken, 1), 'error')}`
          : theirs.length === 0
            ? 'No changes'
            : changesInWords(theirs),
      };
    }),
    sdl,
    supergraph: { before: baseSupergraph || proposed, after: proposed },
    unchanged,
    fileChanges: toFileChanges(changes),
  };
}

type Listed = NonNullable<
  NonNullable<SchemaProposalsQuery['schemaProposals']>['edges']
>[number]['node'];

const scenes: Record<string, (proposal: Listed) => boolean> = {
  'ready for review': proposal =>
    proposal.stage === 'OPEN' && proposal.compositionStatus !== 'ERROR',
  'doesn’t compose': proposal => proposal.compositionStatus === 'ERROR',
  draft: proposal => proposal.stage === 'DRAFT',
  'awaiting implementation': proposal => proposal.stage === 'APPROVED',
  implemented: proposal => proposal.stage === 'IMPLEMENTED',
  canceled: proposal => proposal.stage === 'CLOSED',
};

/** The first proposal of a target that is at the stage a scene of the Proposal page shows. */
export function proposalIdFor(
  data: SchemaProposalsQuery | undefined,
  scene: string,
): string | undefined {
  const find = scenes[scene];
  return find
    ? (data?.schemaProposals?.edges ?? []).map(edge => edge.node).find(find)?.id
    : undefined;
}
