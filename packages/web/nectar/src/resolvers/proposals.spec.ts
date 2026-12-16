import { parse } from 'graphql';
import { createNectar } from '../nectar';

const at = { organizationSlug: 'acme', projectSlug: 'storefront-api', targetSlug: 'production' };

const ask = (nectar: ReturnType<typeof createNectar>, document: string, variables = {}) => {
  const answer = nectar.request(parse(document) as never, variables as never);
  return answer.then(({ data, errors }) => {
    expect(errors).toBeUndefined();
    return data as any;
  });
};

const list = `query ($at: TargetSelectorInput!) {
  schemaProposals(input: { target: { bySelector: $at } }) {
    edges { node {
      id title stage compositionStatus
      checks(input: { latestPerService: true }) { edges { node { __typename serviceName schemaSDL } } }
    } }
  }
  target(reference: { bySelector: $at }) {
    latestSchemaVersion { id meta { author commit } schemaChanges { edges { node { message } } } }
    schemaVersions { edges { node { id } } }
  }
}`;

test('the storefront has a proposal at every stage, and one that does not compose', async () => {
  const { schemaProposals } = await ask(createNectar(), list, { at });
  expect(
    schemaProposals.edges.map(({ node }: any) => [node.title, node.stage, node.compositionStatus]),
  ).toEqual([
    ['Add pronouns and last seen to User', 'OPEN', 'SUCCESS'],
    ['Resolve Order.total in billing', 'OPEN', 'ERROR'],
    ['Remove User.fullName', 'OPEN', 'SUCCESS'],
    ['Cursor pagination for product reviews', 'DRAFT', 'SUCCESS'],
    ['Loyalty points on Product', 'APPROVED', 'SUCCESS'],
    ['Brand on Product', 'IMPLEMENTED', null],
    ['Remove the legacy cart id', 'CLOSED', 'SUCCESS'],
  ]);
});

test('publishing an approved proposal adds a version and implements the proposal', async () => {
  const nectar = createNectar();
  const before = await ask(nectar, list, { at });
  const approved = before.schemaProposals.edges.find(
    ({ node }: any) => node.stage === 'APPROVED',
  ).node;
  const [check] = approved.checks.edges.map(({ node }: any) => node);

  const { schemaPublish } = await ask(
    nectar,
    `mutation ($input: SchemaPublishInput!) {
      schemaPublish(input: $input) { __typename ... on SchemaPublishSuccess { valid } }
    }`,
    {
      input: {
        target: { bySelector: at },
        service: check.serviceName,
        sdl: check.schemaSDL,
        author: 'sam',
        commit: 'f00d123',
      },
    },
  );
  expect(schemaPublish).toEqual({ __typename: 'SchemaPublishSuccess', valid: true });

  const after = await ask(nectar, list, { at });
  expect(after.target.schemaVersions.edges).toHaveLength(
    before.target.schemaVersions.edges.length + 1,
  );
  expect(after.target.latestSchemaVersion.meta).toEqual({
    author: 'Sam Rivera',
    commit: 'f00d123',
  });
  expect(
    after.target.latestSchemaVersion.schemaChanges.edges.map(({ node }: any) => node.message),
  ).toContain("Field 'loyaltyPoints' was added to object type 'Product'");
  expect(
    after.schemaProposals.edges.find(({ node }: any) => node.id === approved.id).node.stage,
  ).toBe('IMPLEMENTED');
});

test('a review can comment and move a proposal, but not to implemented', async () => {
  const nectar = createNectar();
  const { schemaProposals } = await ask(nectar, list, { at });
  const draft = schemaProposals.edges.find(({ node }: any) => node.stage === 'DRAFT').node;
  const review = `mutation ($input: ReviewSchemaProposalInput!) {
    reviewSchemaProposal(input: $input) {
      ok { review { author stageTransition comments { edges { node { body } } } } }
      error { message }
    }
  }`;
  const input = { schemaProposalId: draft.id, serviceName: '' };

  const moved = await ask(nectar, review, {
    input: { ...input, commentBody: 'Ready for a look.', stageTransition: 'OPEN' },
  });
  expect(moved.reviewSchemaProposal.ok.review).toEqual({
    author: 'Sam Rivera',
    stageTransition: 'OPEN',
    comments: { edges: [{ node: { body: 'Ready for a look.' } }] },
  });
  const now = await ask(nectar, list, { at });
  expect(now.schemaProposals.edges.find(({ node }: any) => node.id === draft.id).node.stage).toBe(
    'OPEN',
  );

  const refused = await ask(nectar, review, {
    input: { ...input, stageTransition: 'IMPLEMENTED' },
  });
  expect(refused.reviewSchemaProposal.ok).toBeNull();
});
