import { buildSchema, parse, validate } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const selector = {
  organizationSlug: 'acme',
  projectSlug: 'storefront-api',
  targetSlug: 'production',
};

test('a deployment still in use is held back from retiring, and one long unused is not', () => {
  const nectar = createNectar({ now });
  const Apps = parse(/* GraphQL */ `
    query ($selector: TargetSelectorInput!) {
      target(reference: { bySelector: $selector }) {
        appDeployments(sort: { field: LAST_USED, direction: DESC }) {
          total
          edges {
            node {
              name
              version
              status
              lastUsed
              totalDocumentCount
              documents(filter: { schemaCoordinates: ["Mutation.placeOrder"] }) {
                edges {
                  node {
                    operationName
                  }
                }
              }
            }
          }
        }
      }
    }
  `);
  const retire = parse(/* GraphQL */ `
    mutation ($selector: TargetSelectorInput!, $version: String!, $force: Boolean!) {
      retireAppDeployment(
        input: {
          target: { bySelector: $selector }
          appName: "storefront-android"
          appVersion: $version
          force: $force
        }
      ) {
        ok {
          retiredAppDeployment {
            status
            retiredAt
          }
        }
        error {
          message
          protectionDetails {
            daysSinceLastUsed
            requiredMinDaysInactive
            maxTrafficPercentage
          }
        }
      }
    }
  `);
  type Retired = {
    retireAppDeployment: {
      ok: { retiredAppDeployment: { status: string; retiredAt: string } } | null;
      error: { message: string; protectionDetails: Record<string, number | null> | null } | null;
    };
  };
  type Listed = {
    target: {
      appDeployments: {
        total: number;
        edges: {
          node: {
            name: string;
            version: string;
            status: string;
            lastUsed: string | null;
            documents: { edges: { node: { operationName: string } }[] };
          };
        }[];
      };
    };
  };
  const send = (version: string, force = false) =>
    nectar.mutate<Retired>(retire, { selector, version, force }).data!.retireAppDeployment;

  const listed = nectar.query<Listed>(Apps, { selector });
  expect(listed.errors).toBeUndefined();
  const apps = listed.data!.target.appDeployments;
  expect(apps.total).toBe(16);
  // Most recently used first, and the ones never used last.
  expect(apps.edges.at(-1)!.node.lastUsed).toBeNull();
  expect(new Date(apps.edges[0]!.node.lastUsed!).getTime()).toBeGreaterThan(
    now.getTime() - 5 * 60_000,
  );
  expect(
    apps.edges.find(edge => edge.node.name === 'storefront-web')!.node.documents.edges,
  ).toEqual([{ node: { operationName: 'placeOrder' } }]);

  const held = send('3.8.0');
  expect(held.error?.message).toMatch(
    /^App deployment retirement blocked by protection settings\. App deployment was created 6 days ago, but requires at least 7 days since creation\.$/,
  );
  expect(send('3.6.4').error).toMatchObject({
    message:
      'App deployment retirement blocked by protection settings. App deployment was used 0 days ago, but requires 7 days of inactivity.',
    protectionDetails: {
      daysSinceLastUsed: 0,
      requiredMinDaysInactive: 7,
      maxTrafficPercentage: 1,
    },
  });
  expect(send('3.5.0').ok?.retiredAppDeployment).toEqual({
    status: 'retired',
    retiredAt: now.toISOString(),
  });
  expect(send('3.6.4', true).ok?.retiredAppDeployment.status).toBe('retired');
  expect(send('3.6.4').error?.message).toBe('App deployment is already retired');
});

test("the Lab's saved operations run against the schema it is given", () => {
  const nectar = createNectar({ now });
  const Lab = parse(/* GraphQL */ `
    query ($selector: TargetSelectorInput!) {
      lab(selector: $selector) {
        schema
      }
      target(reference: { bySelector: $selector }) {
        preflightScript {
          sourceCode
        }
        documentCollections {
          edges {
            node {
              id
              name
              operations {
                edges {
                  node {
                    name
                    query
                    variables
                  }
                }
              }
            }
          }
        }
      }
    }
  `);
  const save = parse(/* GraphQL */ `
    mutation ($selector: TargetSelectorInput!, $collection: ID!, $variables: String) {
      createOperationInDocumentCollection(
        selector: $selector
        input: {
          collectionId: $collection
          name: "viewer"
          query: "{ viewer { id } }"
          variables: $variables
        }
      ) {
        ok {
          collection {
            operations {
              edges {
                node {
                  name
                }
              }
            }
          }
        }
        error {
          message
        }
      }
    }
  `);
  type Answer = {
    lab: { schema: string };
    target: {
      preflightScript: { sourceCode: string };
      documentCollections: {
        edges: {
          node: {
            id: string;
            name: string;
            operations: { edges: { node: { name: string; query: string; variables: string } }[] };
          };
        }[];
      };
    };
  };
  type Saved = {
    createOperationInDocumentCollection: {
      ok: { collection: { operations: { edges: { node: { name: string } }[] } } } | null;
      error: { message: string } | null;
    };
  };

  const { data, errors } = nectar.query<Answer>(Lab, { selector });
  expect(errors).toBeUndefined();
  const schema = buildSchema(data!.lab.schema);
  const collections = data!.target.documentCollections.edges.map(edge => edge.node);
  expect(collections.map(collection => collection.name)).toEqual(['Storefront', 'Checkout']);
  for (const operation of collections.flatMap(collection => collection.operations.edges)) {
    expect(validate(schema, parse(operation.node.query)), operation.node.name).toEqual([]);
    expect(() => JSON.parse(operation.node.variables)).not.toThrow();
  }

  const collection = collections[0]!.id;
  expect(
    nectar.mutate<Saved>(save, { selector, collection, variables: '{ upc: 1 }' }).data
      ?.createOperationInDocumentCollection.error?.message,
  ).toBe('Variables must be valid JSON, e.g. {"key": "value"}');
  expect(
    nectar
      .mutate<Saved>(save, { selector, collection, variables: null })
      .data?.createOperationInDocumentCollection.ok?.collection.operations.edges.map(
        edge => edge.node.name,
      ),
  ).toEqual(['productPage', 'search', 'viewer']);
});

test('a CDN token shows its key once, and only its ends afterwards', () => {
  const nectar = createNectar({ now });
  const create = parse(/* GraphQL */ `
    mutation ($selector: TargetSelectorInput!, $alias: String!) {
      createCdnAccessToken(input: { target: { bySelector: $selector }, alias: $alias }) {
        ok {
          secretAccessToken
          cdnUrl
          createdCdnAccessToken {
            firstCharacters
            lastCharacters
          }
        }
        error {
          message
        }
      }
    }
  `);
  type Created = {
    createCdnAccessToken: {
      ok: {
        secretAccessToken: string;
        cdnUrl: string;
        createdCdnAccessToken: { firstCharacters: string; lastCharacters: string };
      } | null;
      error: { message: string } | null;
    };
  };

  expect(
    nectar.mutate<Created>(create, { selector, alias: 'ci' }).data?.createCdnAccessToken.error
      ?.message,
  ).toBe('Must be at least 3 characters long');

  const { ok } = nectar.mutate<Created>(create, { selector, alias: 'CI pipeline' }).data!
    .createCdnAccessToken;
  const { firstCharacters, lastCharacters } = ok!.createdCdnAccessToken;
  expect(ok!.secretAccessToken).toMatch(/^hv2/);
  expect(ok!.secretAccessToken.startsWith(firstCharacters)).toBe(true);
  expect(ok!.secretAccessToken.endsWith(lastCharacters)).toBe(true);
  expect(ok!.cdnUrl).toMatch(/^https:\/\/cdn\.example\.com\/artifacts\/v1\//);
});
