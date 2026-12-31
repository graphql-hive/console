import { existsSync, readFileSync } from 'node:fs';
import { getOperationAST, parse } from 'graphql';
import { createNectar } from './nectar';
import { apiSchema } from './schema/schema';
import { requiredVariables } from './testing/variables';

const now = new Date('2026-11-17T09:30:45.000Z');

describe('every operation the app sends', () => {
  // Written by codegen (`pnpm graphql:generate`), which CI and the dev watcher both run.
  const path = new URL('../../app/src/gql/persisted-documents.json', import.meta.url);

  test('gets an answer without an error', () => {
    expect(existsSync(path), 'run codegen to write the persisted documents').toBe(true);
    const documents = Object.values(
      JSON.parse(readFileSync(path, 'utf8')) as Record<string, string>,
    );
    const failed: string[] = [];
    let answered = 0;

    for (const text of documents) {
      const document = parse(text);
      const operation = getOperationAST(document);
      if (!operation || operation.operation === 'subscription') {
        continue;
      }
      const variables = requiredVariables(apiSchema(), document);
      // Each in its own world, as one may delete or rename what the next asks for.
      const nectar = createNectar({ now });
      const answer =
        operation.operation === 'query'
          ? nectar.query(document, variables)
          : nectar.mutate(document, variables);
      answered++;
      const message = answer.errors?.[0]?.message;
      // The API throws for a member or organization id it doesn't know and refuses an organization
      // the viewer is not in, and the spec invents its ids. It also throws when acme, on Pro
      // already, asks to move to Pro.
      if (
        message &&
        !/^(Member not found|Failed to locate organization |Unable to upgrade to Pro |No access \(reason: "Missing permission for performing 'organization:describe')/.test(
          message,
        )
      ) {
        failed.push(`${operation.name?.value}: ${message}`);
      }
    }

    expect(failed).toEqual([]);
    expect(answered).toBeGreaterThan(100);
    // A world is built for each operation, which is seconds of work beside other specs.
  }, 30_000);
});

describe('answers from the world', () => {
  const organizations = /* GraphQL */ `
    query {
      me {
        displayName
      }
      organizations {
        total
        nodes {
          slug
          plan
          usageRetentionInDays
          me {
            isOwner
            role {
              name
            }
          }
          projects {
            edges {
              node {
                slug
              }
            }
          }
        }
      }
    }
  `;

  test('the viewer sees the organizations they belong to, each with its own projects', () => {
    const { data, errors } = createNectar({ now }).query<{
      me: { displayName: string };
      organizations: {
        total: number;
        nodes: Array<{
          slug: string;
          plan: string;
          usageRetentionInDays: number;
          me: { isOwner: boolean; role: { name: string } };
          projects: { edges: Array<{ node: { slug: string } }> };
        }>;
      };
    }>(organizations);

    expect(errors).toBeUndefined();
    expect(data?.me.displayName).toBe('Sam Rivera');
    const [acme, labs] = data?.organizations.nodes ?? [];
    expect(acme).toMatchObject({
      slug: 'acme',
      plan: 'PRO',
      usageRetentionInDays: 90,
      me: { isOwner: true, role: { name: 'Admin' } },
    });
    expect(acme?.projects.edges.length).toBeGreaterThan(12);
    expect(labs).toMatchObject({
      slug: 'acme-labs',
      plan: 'HOBBY',
      usageRetentionInDays: 7,
      me: { isOwner: false },
      projects: { edges: [] },
    });
  });

  const target = /* GraphQL */ `
    query ($selector: TargetSelectorInput!) {
      target(reference: { bySelector: $selector }) {
        id
        slug
        project {
          slug
          type
          createdAt
        }
      }
    }
  `;
  const selector = {
    organizationSlug: 'acme',
    projectSlug: 'storefront-api',
    targetSlug: 'production',
  };

  test('a target is found by its slugs, with dates counted back from now and an id that never changes', () => {
    type Data = { target: { id: string; project: { createdAt: string } } | null };
    const first = createNectar({ now }).query<Data>(target, { selector });
    const later = createNectar({ now: new Date('2026-11-18T09:30:00.000Z') }).query<Data>(target, {
      selector,
    });

    expect(first.data?.target).toMatchObject({
      slug: 'production',
      project: {
        slug: 'storefront-api',
        type: 'FEDERATION',
        createdAt: '2025-03-25T09:30:00.000Z',
      },
    });
    expect(later.data?.target?.id).toBe(first.data?.target?.id);
    expect(later.data?.target?.project.createdAt).toBe('2025-03-26T09:30:00.000Z');
  });

  test('a slug that is not in the world answers null, not a placeholder', () => {
    const nectar = createNectar({ now });
    const answer = nectar.query(target, { selector: { ...selector, targetSlug: 'nowhere' } });

    expect(answer).toEqual({ data: { target: null } });
    expect(nectar.placeholders()).toEqual([]);
  });
});

describe('fields nobody has written an answer for', () => {
  test('get a placeholder of the right type and are listed', () => {
    const nectar = createNectar({ now });
    const answer = nectar.query(/* GraphQL */ `
      query {
        me {
          email
        }
        admin {
          stats(
            period: { from: "2026-12-01T00:00:00Z", to: "2026-12-16T00:00:00Z" }
            resolution: 4
          ) {
            general {
              operationsOverTime {
                count
              }
            }
          }
        }
      }
    `);

    expect(answer).toEqual({
      data: {
        me: { email: 'sam@example.com' },
        admin: { stats: { general: { operationsOverTime: [] } } },
      },
    });
    expect(nectar.placeholders()).toEqual([
      'AdminGeneralStats.operationsOverTime',
      'AdminQuery.stats',
      'AdminStats.general',
      'Query.admin',
    ]);
  });
});

describe('what nectar refuses', () => {
  test('a mutation sent as a query, so a change never goes unannounced', () => {
    const nectar = createNectar({ now });
    const heard = vi.fn();
    nectar.subscribe(heard);
    const document = /* GraphQL */ `
      mutation {
        deleteOrganization(selector: { organizationSlug: "acme" }) {
          selector {
            organizationSlug
          }
        }
      }
    `;

    expect(nectar.query(document).errors?.[0]?.message).toMatch(/mutation as a query/);
    expect(heard).not.toHaveBeenCalled();
    expect(nectar.mutate(document).errors).toBeUndefined();
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe('answering later, as a server does', () => {
  const light = /* GraphQL */ `
    query {
      me {
        displayName
      }
    }
  `;
  const heavy = /* GraphQL */ `
    query {
      organizationBySlug(organizationSlug: "acme") {
        projects {
          edges {
            node {
              totalRequests(period: { from: "2026-11-10T00:00:00Z", to: "2026-11-17T00:00:00Z" })
            }
          }
        }
      }
    }
  `;

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const settled = async (promise: Promise<unknown>, afterMs: number) => {
    let state = 'waiting';
    promise.then(
      () => (state = 'answered'),
      () => (state = 'failed'),
    );
    await vi.advanceTimersByTimeAsync(afterMs);
    return state;
  };

  test('a usage query takes longer than a lookup, and slow takes four times as long', async () => {
    const middle = () => 0.5;
    const realistic = createNectar({ now, network: 'realistic', random: middle });
    const slow = createNectar({ now, network: 'slow', random: middle });

    expect(await settled(realistic.request(light), 164)).toBe('waiting');
    expect(await settled(realistic.request(light), 165)).toBe('answered');
    expect(await settled(realistic.request(heavy), 949)).toBe('waiting');
    expect(await settled(realistic.request(heavy), 950)).toBe('answered');
    expect(await settled(slow.request(light), 659)).toBe('waiting');
    expect(await settled(slow.request(light), 660)).toBe('answered');
  });

  test('stalled never answers and offline fails like a dropped connection', async () => {
    const stalled = createNectar({ now, network: 'stalled' }).request(light);
    const offline = createNectar({ now, network: 'offline' }).request(light);
    offline.catch(() => {});

    expect(await settled(stalled, 600_000)).toBe('waiting');
    await expect(offline).rejects.toThrow('Failed to fetch');
  });

  test('a mutation is announced when its answer arrives, not when it is sent', async () => {
    const nectar = createNectar({ now, network: 'realistic', random: () => 0.5 });
    const heard = vi.fn();
    nectar.subscribe(heard);
    const sent = nectar.request(/* GraphQL */ `
      mutation {
        deleteOrganization(selector: { organizationSlug: "acme" }) {
          selector {
            organizationSlug
          }
        }
      }
    `);

    expect(await settled(sent, 449)).toBe('waiting');
    expect(heard).not.toHaveBeenCalled();
    expect(await settled(sent, 1)).toBe('answered');
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe("a project's requests", () => {
  const requests = /* GraphQL */ `
    query ($from: DateTime!, $to: DateTime!) {
      project(
        reference: { bySelector: { organizationSlug: "acme", projectSlug: "storefront-api" } }
      ) {
        totalRequests(period: { from: $from, to: $to })
        requestsOverTime(period: { from: $from, to: $to }, resolution: 28) {
          value
        }
      }
    }
  `;
  type Data = { project: { totalRequests: number; requestsOverTime: Array<{ value: number }> } };
  const lastWeek = { from: '2026-11-10T09:30:00.000Z', to: '2026-11-17T09:30:00.000Z' };

  test('come to about the weekly number, and the chart adds up to the total', () => {
    const { project } = createNectar({ now }).query<Data>(requests, lastWeek).data!;
    const charted = project.requestsOverTime.reduce((sum, point) => sum + point.value, 0);

    expect(project.totalRequests).toBeGreaterThan(1_200_000 * 0.9);
    expect(project.totalRequests).toBeLessThan(1_200_000 * 1.1);
    expect(Math.abs(charted - project.totalRequests)).toBeLessThan(28);
  });

  test('do not change for a week that has passed when it is asked about later the same day', () => {
    const before = { from: '2026-11-03T00:00:00.000Z', to: '2026-11-10T00:00:00.000Z' };
    const morning = createNectar({ now }).query<Data>(requests, before);
    const evening = createNectar({ now: new Date('2026-11-17T21:10:00.000Z') }).query<Data>(
      requests,
      before,
    );

    expect(morning.data?.project.totalRequests).toBeGreaterThan(0);
    expect(evening.data).toEqual(morning.data);
  });
});

describe('creating a project', () => {
  const create = /* GraphQL */ `
    mutation ($slug: String!) {
      createProject(
        input: {
          organization: { bySelector: { organizationSlug: "acme" } }
          slug: $slug
          type: SINGLE
        }
      ) {
        ok {
          createdTargets {
            slug
          }
        }
        error {
          message
          inputErrors {
            slug
          }
        }
      }
    }
  `;
  const first = /* GraphQL */ `
    query {
      organizationBySlug(organizationSlug: "acme") {
        projects {
          edges {
            node {
              slug
            }
          }
        }
      }
    }
  `;
  type Projects = {
    organizationBySlug: { projects: { edges: Array<{ node: { slug: string } }> } };
  };
  const firstOf = (nectar: ReturnType<typeof createNectar>) =>
    nectar.query<Projects>(first).data?.organizationBySlug.projects.edges[0]?.node.slug;

  test('puts it first in its organization, with the three targets the API starts a project with', () => {
    const nectar = createNectar({ now });

    expect(nectar.mutate(create, { slug: 'returns' }).data).toEqual({
      createProject: {
        ok: {
          createdTargets: [{ slug: 'production' }, { slug: 'staging' }, { slug: 'development' }],
        },
        error: null,
      },
    });
    expect(firstOf(nectar)).toBe('returns');
    expect(firstOf(createNectar({ now }))).toBe('storefront-api');
  });

  test("refuses a slug that is taken or badly written, in the API's words", () => {
    const nectar = createNectar({ now });

    expect(nectar.mutate(create, { slug: 'checkout' }).data).toEqual({
      createProject: {
        ok: null,
        error: { message: 'Project slug is already taken', inputErrors: { slug: null } },
      },
    });
    expect(nectar.mutate(create, { slug: 'Check Out' }).data).toEqual({
      createProject: {
        ok: null,
        error: {
          message: 'Please check your input.',
          inputErrors: { slug: 'Slug can only contain lowercase letters, numbers and dashes' },
        },
      },
    });
  });
});
