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
    ['Cursor pagination for product reviews', 'DRAFT', 'SUCCESS'],
    ['Add pronouns and last seen to User', 'OPEN', 'SUCCESS'],
    ['Resolve Order.total in billing', 'OPEN', 'ERROR'],
    ['Remove User.fullName', 'OPEN', 'SUCCESS'],
    ['Loyalty points on Product', 'APPROVED', 'SUCCESS'],
    ['Brand on Product', 'IMPLEMENTED', 'SUCCESS'],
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

test('a publish that removes what written checks edit leaves them as they were', async () => {
  const nectar = createNectar();
  const checks = `query ($at: TargetSelectorInput!) {
    target(reference: { bySelector: $at }) {
      latestValidSchemaVersion {
        schemas { edges { node { ... on CompositeSchema { service source } } } }
      }
      schemaChecks(first: 30) {
        edges { node { __typename schemaVersion { id } schemaChanges { edges { node { message } } } } }
      }
    }
  }`;
  const before = await ask(nectar, checks, { at });
  const users = before.target.latestValidSchemaVersion.schemas.edges.find(
    ({ node }: any) => node.service === 'users',
  ).node.source;

  await ask(
    nectar,
    `mutation ($input: SchemaPublishInput!) { schemaPublish(input: $input) { __typename } }`,
    {
      input: {
        target: { bySelector: at },
        service: 'users',
        sdl: users.replace('    legacyId: String\n', ''),
        author: 'sam',
        commit: 'f00d124',
      },
    },
  );

  const after = await ask(nectar, checks, { at });
  expect(after.target.schemaChecks).toEqual(before.target.schemaChecks);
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

const served = `query ($at: TargetSelectorInput!) {
  target(reference: { bySelector: $at }) {
    schemaChecks { edges { node { id } } }
    latestValidSchemaVersion {
      schemas { edges { node { ... on CompositeSchema { service source } } } }
    }
  }
}`;
const check = `mutation ($input: SchemaCheckInput!) {
  schemaCheck(input: $input) {
    __typename
    ... on SchemaCheckSuccess {
      valid
      schemaCheck { id }
      schemaProposalChanges { edges { node { message } } }
    }
    ... on SchemaCheckError { valid schemaCheck { id } errors { edges { node { message } } } }
  }
}`;
const page = `query ($id: ID!, $at: TargetSelectorInput!, $check: ID!) {
  schemaProposal(input: { id: $id }) {
    stage compositionStatus rebasedSupergraphSDL
    all: checks(input: {}) { edges { node { id } } }
    checks(input: { latestPerService: true }) {
      edges { node {
        __typename id serviceName schemaSDL previousSchemaSDL
        meta { author }
        schemaChanges { edges { node { message } } }
      } }
    }
  }
  target(reference: { bySelector: $at }) {
    schemaCheck(id: $check) { id serviceName }
    schemaChecks { edges { node { id } } }
  }
}`;

const draftOf = async (nectar: ReturnType<typeof createNectar>) => {
  const { createSchemaProposal } = await ask(
    nectar,
    `mutation ($input: CreateSchemaProposalInput!) {
      createSchemaProposal(input: $input) { ok { schemaProposal { id } } }
    }`,
    { input: { target: { bySelector: at }, title: 'Probes', author: 'sam', isDraft: true } },
  );
  return createSchemaProposal.ok.schemaProposal.id as string;
};

test('a proposal takes its schemas as checks, one for each service, and a later one replaces it', async () => {
  const nectar = createNectar();
  const before = await ask(nectar, served, { at });
  const [first, second] = before.target.latestValidSchemaVersion.schemas.edges.map(
    ({ node }: any) => node,
  );
  const id = await draftOf(nectar);
  const send = (service: string, sdl: string) =>
    ask(nectar, check, {
      input: {
        target: { bySelector: at },
        schemaProposalId: id,
        service,
        sdl,
        meta: { author: 'Sam Rivera', commit: '' },
      },
    });

  const one = await send(first.service, `${first.source}\ntype ProbeOne { id: ID }\n`);
  expect(one.schemaCheck.__typename).toBe('SchemaCheckSuccess');
  expect(one.schemaCheck.schemaProposalChanges.edges.map(({ node }: any) => node.message)).toEqual([
    "Type 'ProbeOne' was added",
    "Field 'id' was added to object type 'ProbeOne'",
  ]);
  await send(second.service, `${second.source}\ntype ProbeTwo { id: ID }\n`);
  const again = await send(first.service, `${first.source}\ntype ProbeThree { id: ID }\n`);

  const { schemaProposal, target } = await ask(nectar, page, {
    id,
    at,
    check: again.schemaCheck.schemaCheck.id,
  });
  expect(schemaProposal.all.edges).toHaveLength(3);
  expect(
    schemaProposal.checks.edges.map(({ node }: any) => [
      node.serviceName,
      node.meta.author,
      node.schemaChanges.edges[0].node.message,
      node.previousSchemaSDL === (node.serviceName === first.service ? first : second).source,
    ]),
  ).toEqual([
    [first.service, 'Sam Rivera', "Type 'ProbeThree' was added", true],
    [second.service, 'Sam Rivera', "Type 'ProbeTwo' was added", true],
  ]);
  expect(schemaProposal.compositionStatus).toBe('SUCCESS');
  expect(schemaProposal.rebasedSupergraphSDL).toContain('ProbeThree');
  expect(schemaProposal.rebasedSupergraphSDL).toContain('ProbeTwo');
  expect(schemaProposal.rebasedSupergraphSDL).not.toContain('ProbeOne');
  // The check has its own page, and the target's list of checks is left as it was.
  expect(target.schemaCheck).toEqual({
    id: again.schemaCheck.schemaCheck.id,
    serviceName: first.service,
  });
  expect(target.schemaChecks.edges).toEqual(before.target.schemaChecks.edges);
});

test('a proposal made in the session is implemented by publishing what it asks for', async () => {
  const nectar = createNectar();
  const { target } = await ask(nectar, served, { at });
  const [service] = target.latestValidSchemaVersion.schemas.edges.map(({ node }: any) => node);
  const id = await draftOf(nectar);
  const sdl = `${service.source}\ntype Probe { id: ID }\n`;
  const input = { target: { bySelector: at }, service: service.service, sdl };
  await ask(nectar, check, { input: { ...input, schemaProposalId: id } });
  await ask(
    nectar,
    `mutation ($input: ReviewSchemaProposalInput!) {
      reviewSchemaProposal(input: $input) { ok { review { id } } }
    }`,
    { input: { schemaProposalId: id, serviceName: '', stageTransition: 'APPROVED' } },
  );
  await ask(
    nectar,
    `mutation ($input: SchemaPublishInput!) { schemaPublish(input: $input) { __typename } }`,
    { input: { ...input, author: 'sam', commit: 'f00d456' } },
  );
  const { schemaProposal } = await ask(nectar, page, { id, at, check: '' });
  expect(schemaProposal.stage).toBe('IMPLEMENTED');
});

test('a check without a proposal joins the checks of the target, failed when it does not compose', async () => {
  const nectar = createNectar();
  const before = await ask(nectar, served, { at });
  const [service] = before.target.latestValidSchemaVersion.schemas.edges.map(
    ({ node }: any) => node,
  );
  const input = { target: { bySelector: at }, service: service.service };

  const broken = await ask(nectar, check, {
    input: { ...input, sdl: `${service.source}\ntype Probe { owner: Nobody }\n` },
  });
  expect(broken.schemaCheck.__typename).toBe('SchemaCheckError');
  expect(broken.schemaCheck.valid).toBe(false);
  expect(broken.schemaCheck.errors.edges.length).toBeGreaterThan(0);

  const after = await ask(nectar, served, { at });
  expect(after.target.schemaChecks.edges.map(({ node }: any) => node.id)).toEqual([
    broken.schemaCheck.schemaCheck.id,
    ...before.target.schemaChecks.edges.map(({ node }: any) => node.id),
  ]);
});

test('a check is refused without a service name, or for a proposal of another target', async () => {
  const nectar = createNectar();
  const refusal = async (input: object) => {
    const { schemaCheck } = await ask(nectar, check, {
      input: { target: { bySelector: at }, sdl: 'type Query { ok: Boolean }', ...input },
    });
    return [schemaCheck.__typename, schemaCheck.errors.edges[0].node.message];
  };
  expect(await refusal({})).toEqual(['SchemaCheckError', 'Missing service name']);
  expect(await refusal({ service: 'users', schemaProposalId: 'nothing' })).toEqual([
    'SchemaCheckError',
    'Invalid schema proposal reference. No proposal found with that ID for the target.',
  ]);
});
