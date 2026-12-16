import type { Resolvers } from '../__generated__/types';
import { connection } from '../answer/connection';
import { everyTarget, targetBy } from '../answer/find';
import {
  historyOf,
  proposalsOf,
  publish,
  type ChangeNode,
  type ProposalNode,
  type ReviewNode,
} from '../world/history';
import { idOf } from '../world/ids';
import { ago } from '../world/time';
import type { Schema } from '../world/types';
import type { World } from '../world/world';

const authorOf = (world: World, by: string) => world.person(by)?.displayName ?? by;

const proposalBy = (world: World, id: string) =>
  everyTarget(world)
    .flatMap(target => proposalsOf(target))
    .find(proposal => proposal.id === id);

const reviewBy = (world: World, id: string) =>
  everyTarget(world)
    .flatMap(target => proposalsOf(target))
    .flatMap(proposal => proposal.reviews)
    .find(review => review.id === id);

/** A proposal's newest check for each service: what it asks for as it stands. */
const latestChecks = (proposal: ProposalNode) => {
  const seen = new Set<string>();
  return historyOf(proposal.target)
    .checksOf(proposal)
    .filter(check => {
      const service = check.check.service ?? '';
      const first = !seen.has(service);
      seen.add(service);
      return first;
    });
};

const servicesOf = (schema: Schema) =>
  'sdl' in schema ? [{ name: null, sdl: schema.sdl }] : schema.services;

const listed = <Node extends { id: string }>(nodes: readonly Node[]) => ({
  ...connection(nodes),
  nodes: [...nodes],
  total: nodes.length,
  totalCount: nodes.length,
});

const commentsOf = (review: ReviewNode, world: World, now: Date) => [
  ...(review.data.body
    ? [
        {
          id: idOf('comment', review.id),
          author: authorOf(world, review.data.by),
          body: review.data.body,
          createdAt: ago(now, review.data.ago),
          updatedAt: null,
        },
      ]
    : []),
  ...review.replies.map(reply => ({
    id: reply.id,
    author: authorOf(world, reply.by),
    body: reply.body,
    createdAt: ago(now, reply.ago),
    updatedAt: null,
  })),
];

export const proposalResolvers: Resolvers = {
  Query: {
    schemaProposals: (_, { input, first, after }, { world }) => {
      const target = targetBy(world, input.target);
      const stages = input.stages;
      return connection(
        (target ? proposalsOf(target) : []).filter(
          proposal => !stages || stages.includes(proposal.stage),
        ),
        { first, after },
      );
    },
    schemaProposal: (_, { input }, { world }) => proposalBy(world, input.id) ?? null,
  },
  SchemaProposal: {
    title: proposal => proposal.data.title,
    description: proposal => proposal.data.description,
    author: (proposal, _args, { world }) => authorOf(world, proposal.data.by),
    createdAt: (proposal, _args, { now }) => ago(now, proposal.data.created),
    updatedAt: (proposal, _args, { now }) => ago(now, proposal.updated),
    reviews: (proposal, page) => connection(proposal.reviews, page),
    checks: (proposal, { input, first, after }) =>
      connection(
        input.latestPerService
          ? latestChecks(proposal)
          : historyOf(proposal.target).checksOf(proposal),
        { first, after },
      ),
    compositionStatus: proposal => {
      const checks = latestChecks(proposal);
      return checks.length === 0
        ? null
        : checks.every(check => check.composed.sdl)
          ? 'SUCCESS'
          : 'ERROR';
    },
    compositionStatusReason: proposal =>
      latestChecks(proposal)
        .flatMap(check => check.composed.errors)
        .join('\n') || null,
    compositionTimestamp: (proposal, _args, { now }) => {
      const [latest] = latestChecks(proposal);
      return latest ? ago(now, latest.check.ago) : null;
    },
    rebasedSchemaSDL: (proposal, _args, { now, world }) => {
      const [latest] = latestChecks(proposal);
      return latest
        ? listed(
            servicesOf(latest.schema).map(service => ({
              __typename: 'CompositeSchema' as const,
              id: idOf('schema', latest.id, service.name ?? ''),
              service: service.name,
              source: service.sdl,
              author: authorOf(world, latest.check.by),
              commit: latest.check.commit,
              date: ago(now, latest.check.ago),
            })),
          )
        : null;
    },
    rebasedSupergraphSDL: proposal => latestChecks(proposal)[0]?.composed.supergraph ?? null,
  },
  SchemaProposalReview: {
    author: (review, _args, { world }) => authorOf(world, review.data.by),
    createdAt: (review, _args, { now }) => ago(now, review.data.ago),
    comments: (review, page, { world, now }) => connection(commentsOf(review, world, now), page),
    schemaCoordinate: review => review.data.coordinate ?? null,
    serviceName: review => review.data.service ?? '',
    stageTransition: review => review.data.moved ?? null,
    lineText: () => null,
  },
  Mutation: {
    createSchemaProposal: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      const title = input.title.trim();
      if (!target || title.length === 0) {
        return {
          ok: null,
          error: {
            message: target ? 'Please check your input.' : 'Target not found.',
            details: { title: target ? 'Title is required' : null, description: null },
          },
        };
      }
      const proposals = proposalsOf(target);
      const schemaProposal: ProposalNode = {
        id: idOf('proposal', target.id, String(proposals.length + 1)),
        target,
        data: {
          title,
          description: input.description ?? '',
          stage: input.isDraft ? 'DRAFT' : 'OPEN',
          by: world.viewer.key,
          created: {},
        },
        stage: input.isDraft ? 'DRAFT' : 'OPEN',
        updated: {},
        reviews: [],
      };
      proposals.unshift(schemaProposal);
      return { ok: { schemaProposal }, error: null };
    },
    reviewSchemaProposal: (_, { input }, { world }) => {
      const proposal = proposalBy(world, input.schemaProposalId);
      const body = (input.commentBody ?? '').trim();
      const moved = input.stageTransition ?? undefined;
      const problem = !proposal
        ? 'Proposal not found.'
        : !body && !moved
          ? 'A review needs a comment or a stage.'
          : moved === 'IMPLEMENTED'
            ? 'A proposal is implemented when its changes are published, not by a review.'
            : proposal.stage === 'IMPLEMENTED' && moved
              ? 'An implemented proposal cannot change stage.'
              : null;
      if (!proposal || problem) {
        return { ok: null, error: { message: problem ?? '' } };
      }
      const review: ReviewNode = {
        id: idOf('review', proposal.id, String(proposal.reviews.length)),
        proposal,
        data: {
          ago: {},
          by: world.viewer.key,
          body: body || undefined,
          coordinate: input.coordinate ?? undefined,
          service: input.serviceName || undefined,
          moved,
        },
        replies: [],
      };
      proposal.reviews.push(review);
      if (moved) {
        proposal.stage = moved;
        proposal.updated = {};
      }
      return { ok: { review }, error: null };
    },
    replyToSchemaProposalReview: (_, { input }, { world, now }) => {
      const review = reviewBy(world, input.schemaProposalReviewId);
      const body = input.body.trim();
      if (!review || !body) {
        return {
          ok: null,
          error: { message: review ? 'A reply needs some text.' : 'Review not found.' },
        };
      }
      const reply = {
        id: idOf('reply', review.id, String(review.replies.length)),
        ago: {},
        by: world.viewer.key,
        body,
      };
      review.replies.push(reply);
      return {
        ok: {
          reply: {
            id: reply.id,
            author: authorOf(world, reply.by),
            body,
            createdAt: ago(now, {}),
            updatedAt: null,
          },
        },
        error: null,
      };
    },
    schemaPublish: (_, { input }, { world }) => {
      const target = input.target ? targetBy(world, input.target) : undefined;
      const sdl = input.schema?.sdl ?? input.sdl;
      if (!target || !sdl) {
        throw new Error('A publish needs a target and an SDL.');
      }
      const federated = target.project.data.type !== 'SINGLE';
      if (federated && !input.service) {
        return {
          __typename: 'SchemaPublishMissingServiceError',
          message: 'Can not publish schema for a federation project without a service name.',
        };
      }
      const first = historyOf(target).versions.length === 0;
      const { version } = publish(target, {
        sdl,
        service: federated ? (input.service ?? undefined) : undefined,
        by: input.author,
        commit: input.commit,
      });
      const changes = (list: readonly ChangeNode[]) => (list.length > 0 ? listed(list) : null);
      return version.composed.sdl
        ? {
            __typename: 'SchemaPublishSuccess',
            initial: first,
            valid: true,
            changes: changes(version.changes),
            message: null,
            linkToWebsite: null,
          }
        : {
            __typename: 'SchemaPublishError',
            valid: false,
            changes: null,
            errors: listed(
              version.composed.errors.map((message, index) => ({
                id: idOf('error', version.id, String(index)),
                message,
              })),
            ),
            linkToWebsite: null,
          };
    },
  },
};
