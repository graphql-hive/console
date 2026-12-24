import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const period = { from: '2026-12-09T15:20:00Z', to: '2026-12-16T15:20:00Z' };
const project = { bySelector: { organizationSlug: 'acme', projectSlug: 'storefront-api' } };
const at = (targetSlug: string) => ({ bySelector: { ...project.bySelector, targetSlug } });

const Target = parse(/* GraphQL */ `
  query Target($target: TargetReferenceInput!, $period: DateRangeInput!) {
    target(reference: $target) {
      id
      slug
      totalRequests(period: $period)
      hasSchema
      graphqlEndpointUrl
      conditionalBreakingChangeConfiguration {
        isEnabled
        period
        targets {
          slug
        }
        excludedClients
      }
      project {
        targets {
          edges {
            node {
              slug
            }
          }
        }
      }
    }
  }
`);
const Rename = parse(/* GraphQL */ `
  mutation Rename($input: UpdateTargetSlugInput!) {
    updateTargetSlug(input: $input) {
      ok {
        selector {
          targetSlug
        }
      }
      error {
        message
      }
    }
  }
`);
const Create = parse(/* GraphQL */ `
  mutation Create($input: CreateTargetInput!) {
    createTarget(input: $input) {
      ok {
        createdTarget {
          id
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
`);
const Delete = parse(/* GraphQL */ `
  mutation Delete($input: DeleteTargetInput!) {
    deleteTarget(input: $input) {
      ok {
        deletedTargetId
      }
    }
  }
`);
const Conditional = parse(/* GraphQL */ `
  mutation Conditional($input: UpdateTargetConditionalBreakingChangeConfigurationInput!) {
    updateTargetConditionalBreakingChangeConfiguration(input: $input) {
      ok {
        target {
          conditionalBreakingChangeConfiguration {
            period
            excludedClients
          }
        }
      }
      error {
        inputErrors {
          period
          percentage
        }
      }
    }
  }
`);
const Checks = parse(/* GraphQL */ `
  query Checks($target: TargetReferenceInput!) {
    target(reference: $target) {
      schemaChecks(first: 50) {
        edges {
          node {
            __typename
            id
            ... on FailedSchemaCheck {
              canBeApprovedByViewer
            }
            ... on SuccessfulSchemaCheck {
              isApproved
              approvalComment
            }
          }
        }
      }
    }
  }
`);
const Approve = parse(/* GraphQL */ `
  mutation Approve($input: ApproveFailedSchemaCheckInput!) {
    approveFailedSchemaCheck(input: $input) {
      ok {
        schemaCheck {
          __typename
        }
      }
      error {
        message
      }
    }
  }
`);
const Token = parse(/* GraphQL */ `
  mutation Token($input: CreateTokenInput!) {
    createToken(input: $input) {
      ok {
        secret
        createdToken {
          alias
        }
      }
    }
  }
`);

function read(nectar: ReturnType<typeof createNectar>, slug: string) {
  const result = nectar.query(Target, { target: at(slug), period });
  expect(result.errors).toBeUndefined();
  return (result.data as any).target;
}

describe('targets', () => {
  test('a renamed target keeps its id, usage and schema', () => {
    const nectar = createNectar({ now });
    const before = read(nectar, 'production');

    const taken = nectar.mutate(Rename, { input: { target: at('production'), slug: 'staging' } });
    expect((taken.data as any).updateTargetSlug.error.message).toBe('Target slug is already taken');

    const renamed = nectar.mutate(Rename, { input: { target: at('production'), slug: 'live' } });
    expect((renamed.data as any).updateTargetSlug.ok.selector.targetSlug).toBe('live');

    expect(read(nectar, 'production')).toBeNull();
    const after = read(nectar, 'live');
    expect(after).toMatchObject({
      id: before.id,
      slug: 'live',
      totalRequests: before.totalRequests,
      hasSchema: true,
    });
    expect(before.totalRequests).toBeGreaterThan(0);
  });

  test('a new target is empty, comes last, and can be deleted', () => {
    const nectar = createNectar({ now });

    const reserved = nectar.mutate(Create, { input: { project, slug: 'new' } });
    expect((reserved.data as any).createTarget.error.inputErrors.slug).toBe('Slug is reserved');

    const made = nectar.mutate(Create, { input: { project, slug: 'qa' } });
    expect(made.errors).toBeUndefined();
    const target = read(nectar, 'qa');
    expect(target).toMatchObject({ totalRequests: 0, hasSchema: false, graphqlEndpointUrl: null });
    expect(target.conditionalBreakingChangeConfiguration).toMatchObject({
      isEnabled: false,
      period: 30,
      targets: [],
    });
    expect(target.project.targets.edges.at(-1).node.slug).toBe('qa');

    nectar.mutate(Delete, { input: { target: at('qa') } });
    expect(read(nectar, 'qa')).toBeNull();
  });

  test('conditional breaking changes are held to the plan retention', () => {
    const nectar = createNectar({ now });
    expect(read(nectar, 'production').conditionalBreakingChangeConfiguration).toEqual({
      isEnabled: true,
      period: 30,
      targets: [{ slug: 'production' }, { slug: 'staging' }],
      excludedClients: ['back-office'],
    });

    const input = (configuration: object) => ({
      input: { target: at('production'), conditionalBreakingChangeConfiguration: configuration },
    });
    const refused = nectar.mutate(Conditional, input({ period: 91, percentage: 0.125 }));
    expect(
      (refused.data as any).updateTargetConditionalBreakingChangeConfiguration.error.inputErrors,
    ).toEqual({
      period: 'Period must be at most 90 days, the data retention period of your organization',
      percentage: 'Percentage can have at most 2 decimal places, e.g. 0.25',
    });

    const saved = nectar.mutate(Conditional, input({ period: 14, excludedClients: [] }));
    expect(
      (saved.data as any).updateTargetConditionalBreakingChangeConfiguration.ok.target
        .conditionalBreakingChangeConfiguration,
    ).toEqual({ period: 14, excludedClients: ['back-office'] });
  });

  test('approving a failed check lets its breaking changes through', () => {
    const nectar = createNectar({ now });
    const checks = () =>
      (
        nectar.query(Checks, { target: at('production') }).data as any
      ).target.schemaChecks.edges.map((edge: any) => edge.node);
    const failed = checks().find((check: any) => check.canBeApprovedByViewer);
    expect(failed).toBeDefined();

    const result = nectar.mutate(Approve, {
      input: {
        ...at('production').bySelector,
        schemaCheckId: failed.id,
        comment: 'Mobile already moved off it.',
      },
    });
    expect((result.data as any).approveFailedSchemaCheck).toEqual({
      ok: { schemaCheck: { __typename: 'SuccessfulSchemaCheck' } },
      error: null,
    });
    expect(checks().find((check: any) => check.id === failed.id)).toMatchObject({
      isApproved: true,
      approvalComment: 'Mobile already moved off it.',
    });
  });

  test('a registry token shows its secret once', () => {
    const result = createNectar({ now }).mutate(Token, {
      input: {
        ...at('production').bySelector,
        name: 'Deploy',
        organizationScopes: [],
        projectScopes: [],
        targetScopes: [],
      },
    });
    const { secret, createdToken } = (result.data as any).createToken.ok;
    expect(secret).toMatch(/^[0-9a-f]{32}$/);
    expect(createdToken.alias).toBe(`${secret.slice(0, 3)}${'*'.repeat(26)}${secret.slice(-3)}`);
  });
});
