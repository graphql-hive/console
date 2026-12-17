import { graphql } from '../__generated__';
import type { SchemaProposalsQuery, SchemaProposalStage } from '../__generated__/graphql';
import type { ProposalRow } from '../../components/blocks/proposals/proposals-block';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import { stageStatus, proposalsWords as words, type ProposalStage } from '../proposals';
import { timeAgo } from './format';

/** Every proposal on a target, most recently updated first. */
export const SchemaProposalsDocument = graphql(`
  query SchemaProposals($input: SchemaProposalsInput!, $first: Int!) {
    schemaProposals(first: $first, input: $input) {
      pageInfo {
        hasNextPage
      }
      edges {
        node {
          id
          title
          stage
          author
          createdAt
          updatedAt
          compositionStatus
          checks(first: 20, input: { latestPerService: true }) {
            edges {
              node {
                id
                serviceName
              }
            }
          }
        }
      }
    }
  }
`);

/** The API's stages as the pages name them. */
export const stageOf: Record<SchemaProposalStage, ProposalStage> = {
  DRAFT: 'draft',
  OPEN: 'review',
  APPROVED: 'awaiting',
  IMPLEMENTED: 'implemented',
  CLOSED: 'canceled',
};

export type ProposalListRow = Omit<ProposalRow, 'stage' | 'href' | 'render'> & {
  stage: ProposalStage;
  created: string;
  moved: string;
};

/** The proposals as the Proposals block lists them. */
export const toProposalRows = (
  data: SchemaProposalsQuery | undefined,
  now: Date,
): ProposalListRow[] =>
  (data?.schemaProposals?.edges ?? []).map(({ node: proposal }) => ({
    id: proposal.id,
    title: proposal.title,
    stage: stageOf[proposal.stage],
    subgraphs: [
      ...new Set(
        (proposal.checks?.edges ?? []).flatMap(edge =>
          edge.node.serviceName ? [edge.node.serviceName] : [],
        ),
      ),
    ],
    author: proposal.author.split(' ')[0] ?? proposal.author,
    // Nothing is said until Hive has composed the proposal.
    composition: {
      label:
        proposal.compositionStatus === 'ERROR'
          ? words.composition.doesnt
          : proposal.compositionStatus === 'SUCCESS'
            ? words.composition.composes
            : words.composition.notYet,
    },
    updated: timeAgo(proposal.updatedAt, now),
    created: timeAgo(proposal.createdAt, now),
    moved: timeAgo(proposal.updatedAt, now),
  }));

/** "Three proposals are ready for review." */
export function proposalsHead(rows: readonly ProposalListRow[]): string {
  const ready = rows.filter(row => row.stage === 'review').length;
  return words.head(ready);
}

/** How many proposals are at each stage, with the oldest or latest where it says something. */
export function toStageStats(rows: readonly ProposalListRow[]): StatGroupEntry[] {
  const at = (stage: ProposalStage) => rows.filter(row => row.stage === stage);
  const stat = (
    stage: ProposalStage,
    caption: (found: ProposalListRow[]) => string | undefined,
  ) => {
    const found = at(stage);
    return {
      label: stageStatus[stage].label,
      value: String(found.length),
      caption: found.length > 0 ? caption(found) : undefined,
    };
  };
  return [
    stat('draft', () => words.stats.draft),
    stat('review', found => words.stats.review(found.at(-1)!.created)),
    stat('awaiting', found => words.stats.awaiting(found[0]!.moved)),
    stat('implemented', found => words.stats.implemented(found[0]!.moved)),
    stat('canceled', () => undefined),
  ];
}

/** One proposal: its stage, what its latest checks found, and its review threads. */
export const SchemaProposalDocument = graphql(`
  query SchemaProposal($id: ID!) {
    schemaProposal(input: { id: $id }) {
      id
      title
      description
      stage
      author
      createdAt
      updatedAt
      compositionStatus
      compositionStatusReason
      rebasedSupergraphSDL
      checks(first: 20, input: { latestPerService: true }) {
        edges {
          node {
            __typename
            id
            createdAt
            serviceName
            schemaSDL
            hasSchemaCompositionErrors
            unapprovedBreakingSchemaChangeCount
            meta {
              author
              commit
            }
            schemaVersion {
              id
              supergraph
              schemas {
                edges {
                  node {
                    __typename
                    ... on CompositeSchema {
                      id
                      service
                      commit
                      source
                    }
                    ... on SingleSchema {
                      id
                      commit
                      source
                    }
                  }
                }
              }
            }
            schemaChanges {
              edges {
                node {
                  message(withSafeBasedOnUsageNote: false)
                  kind
                  path
                  severityLevel
                  isSafeBasedOnUsage
                }
              }
            }
            ... on FailedSchemaCheck {
              compositionErrors {
                edges {
                  node {
                    message
                  }
                }
              }
            }
          }
        }
      }
      reviews(first: 30) {
        edges {
          node {
            id
            author
            createdAt
            schemaCoordinate
            serviceName
            stageTransition
            lineText
            comments(first: 200) {
              edges {
                node {
                  id
                  author
                  body
                  createdAt
                }
              }
            }
          }
        }
      }
    }
  }
`);

export const ReviewSchemaProposalDocument = graphql(`
  mutation ReviewSchemaProposal($input: ReviewSchemaProposalInput!) {
    reviewSchemaProposal(input: $input) {
      ok {
        review {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

export const ReplyToSchemaProposalReviewDocument = graphql(`
  mutation ReplyToSchemaProposalReview($input: ReplyToSchemaProposalReviewInput!) {
    replyToSchemaProposalReview(input: $input) {
      ok {
        reply {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

export const CreateSchemaProposalDocument = graphql(`
  mutation CreateSchemaProposal($input: CreateSchemaProposalInput!) {
    createSchemaProposal(input: $input) {
      ok {
        schemaProposal {
          id
        }
      }
      error {
        message
        details {
          title
          description
        }
      }
    }
  }
`);

/** A proposal takes its schemas as checks: one is sent for each subgraph it changes. */
export const ProposeSchemaDocument = graphql(`
  mutation ProposeSchema($input: SchemaCheckInput!) {
    schemaCheck(input: $input) {
      __typename
      ... on SchemaCheckSuccess {
        schemaCheck {
          id
        }
      }
      ... on SchemaCheckError {
        schemaCheck {
          id
        }
        errors {
          edges {
            node {
              message
            }
          }
        }
      }
    }
  }
`);
