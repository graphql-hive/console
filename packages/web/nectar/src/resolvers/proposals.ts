import type { Resolvers } from '../__generated__/types';
import { allowed } from '../answer/can';
import { connection } from '../answer/connection';
import { everyTarget, targetBy } from '../answer/find';
import {
  historyOf,
  latestChecksOf,
  proposalsOf,
  proposedOf,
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

const latestChecks = latestChecksOf;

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
      const proposed = proposedOf(proposal);
      return proposed ? (proposed.composed.sdl ? 'SUCCESS' : 'ERROR') : null;
    },
    compositionStatusReason: proposal => proposedOf(proposal)?.composed.errors.join('\n') || null,
    compositionTimestamp: (proposal, _args, { now }) => {
      const [latest] = latestChecks(proposal);
      return latest ? ago(now, latest.check.ago) : null;
    },
    rebasedSchemaSDL: (proposal, _args, { now, world }) => {
      const [latest] = latestChecks(proposal);
      return latest
        ? listed(
            servicesOf(proposedOf(proposal)!.schema).map(service => ({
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
    rebasedSupergraphSDL: proposal => proposedOf(proposal)?.composed.supergraph ?? null,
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
      allowed(world, target, 'schemaProposal:modify');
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
      allowed(world, proposal.target, 'schemaProposal:describe');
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
      allowed(world, review.proposal.target, 'schemaProposal:describe');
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
    schemaCheck: (_, { input }, { world }) => {
      const target = input.target ? targetBy(world, input.target) : undefined;
      const refused = (message: string) => ({
        __typename: 'SchemaCheckError' as const,
        valid: false,
        changes: null,
        schemaProposalChanges: null,
        warnings: null,
        schemaCheck: null,
        errors: listed([{ id: idOf('error', message), message, path: null }]),
      });
      // The CLI's token names the target. Nectar has no token to read one from.
      if (!target) {
        return refused('A check needs a target.');
      }
      allowed(world, target, 'schemaCheck:create');
      const proposal = input.schemaProposalId
        ? proposalBy(world, input.schemaProposalId)
        : undefined;
      if (input.schemaProposalId && proposal?.target !== target) {
        return refused(
          'Invalid schema proposal reference. No proposal found with that ID for the target.',
        );
      }
      const federated = target.project.data.type !== 'SINGLE';
      // The API lowers a service's name, and the app sends an empty one for a monolith.
      const service = input.service?.toLowerCase() || undefined;
      if (federated && !service) {
        return refused('Missing service name');
      }
      if (!federated && input.url != null) {
        return refused('url is only supported by distributed projects');
      }
      const standing = target.data.schema ?? target.project.data.schema;
      const known =
        standing && 'services' in standing && standing.services.some(one => one.name === service);
      if (federated && !known && !/^[a-zA-Z][\w_-]{0,63}$/.test(service!)) {
        return refused(
          'Invalid service name. Service name must be 64 characters or less, must start with a letter, and can only contain alphanumeric characters, dash (-), or underscore (_).',
        );
      }
      const history = historyOf(target);
      const initial = history.versions.length === 0;
      const node = history.run(
        {
          ago: {},
          by: input.meta?.author ?? world.viewer.key,
          commit: input.meta?.commit ?? '',
          service: federated ? service : undefined,
          context: input.contextId ?? undefined,
          sdl: input.sdl,
        },
        proposal,
      );
      const changes = node.changes.length > 0 ? listed(node.changes) : null;
      const warnings = node.policy.filter(finding => finding.severity === 'warning');
      const about = {
        changes,
        schemaProposalChanges: proposal ? changes : null,
        warnings:
          warnings.length > 0
            ? listed(
                warnings.map((finding, index) => ({
                  id: idOf('warning', node.id, String(index)),
                  message: finding.message,
                  source: finding.rule,
                  line: null,
                  column: null,
                })),
              )
            : null,
        schemaCheck: node,
      };
      if (node.__typename === 'SuccessfulSchemaCheck') {
        return { __typename: 'SchemaCheckSuccess', valid: true, initial, ...about };
      }
      const errors = [
        ...node.composed.errors,
        ...node.unapproved.map(change => change.change.message),
        ...node.policy
          .filter(finding => finding.severity === 'error')
          .map(finding => finding.message),
      ];
      return {
        __typename: 'SchemaCheckError',
        valid: false,
        ...about,
        errors: listed(
          errors.map((message, index) => ({
            id: idOf('error', node.id, String(index)),
            message,
            path: null,
          })),
        ),
      };
    },
    schemaPublish: (_, { input }, { world }) => {
      const target = input.target ? targetBy(world, input.target) : undefined;
      const sdl = input.schema?.sdl ?? input.sdl;
      if (!target || !sdl) {
        throw new Error('A publish needs a target and an SDL.');
      }
      allowed(world, target, 'schemaVersion:publish');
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
