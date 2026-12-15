// @vitest-environment jsdom
import { makeFragmentData } from '@/gql';
import { SchemaChangeKind, SeverityLevelType } from '@/gql/graphql';
import { fireEvent, render, screen } from '@testing-library/react';
import { RouterAt } from '../../../../foundry.router';
import { PATH } from './changes-block.fixtures';
import {
  ChangesBlock,
  ChangesBlock_SchemaChangeWithUsageFragment,
  ChangesBlock_SchemaCheckConditionalBreakingChangeMetadataFragment,
  CompositionErrorsList,
  labelize,
} from './errors-and-changes';

vi.mock('@/lib/hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/hooks')>()),
  useSlugs: () => ({ organizationSlug: 'acme', projectSlug: 'shop', targetSlug: 'production' }),
}));

describe('labelize', () => {
  it('wraps single- and double-quoted segments in a Label and drops the quotes', () => {
    const { container } = render(<>{labelize('Field "User.id" conflicts with \'Account.id\'')}</>);
    const labels = [...container.querySelectorAll('span')].map(label => label.textContent);
    expect(labels).toEqual(['User.id', 'Account.id']);
    expect(container.textContent).toBe('Field User.id conflicts with Account.id');
  });

  it('leaves a message without quotes untouched', () => {
    const { container } = render(<>{labelize('Composition succeeded')}</>);
    expect(container.querySelectorAll('span')).toHaveLength(0);
    expect(container.textContent).toBe('Composition succeeded');
  });
});

describe('CompositionErrorsList', () => {
  it('renders the title and lifts a satisfiability query into a code block', () => {
    const query = '{\n  user {\n    orders\n  }\n}';
    const { container, getByText } = render(
      <CompositionErrorsList
        title="Composition Errors"
        errors={[
          {
            message: `The following supergraph API query:\n${query}\ncannot be satisfied by the subgraphs because:\n- from subgraph "users": cannot find field "User.orders".`,
          },
        ]}
      />,
    );
    getByText('Composition Errors');
    expect(container.querySelector('pre')?.textContent).toBe(query);
    // The same section heading as the change lists, with its explainer beside it.
    const heading = container.querySelector('[data-testid="composition-errors-title"]')!;
    expect(heading.textContent).toContain('Composition Errors');
    expect(heading.querySelector('[data-testid="composition-errors-info"]')).toBeTruthy();
  });
});

describe('ChangesBlock', () => {
  it('puts the deployment count beside the other badges, not in the message', async () => {
    const change = makeFragmentData(
      {
        __typename: 'SchemaChange' as const,
        path: ['CreateOrderInput', 'note'],
        usageCoordinate: 'CreateOrderInput',
        appDeploymentCoordinates: ['CreateOrderInput', 'CreateOrderInput.note'],
        message: "Input field 'CreateOrderInput.note' changed type from 'String' to 'String!'",
        severityLevel: SeverityLevelType.Breaking,
        severityReason:
          'Changing the type of an input field can cause existing queries that use this field to error.',
        isSafeBasedOnUsage: false,
        isUsageTracked: true,
        kind: SchemaChangeKind.InputFieldTypeChanged,
        approval: null,
        usageStatistics: {
          __typename: 'SchemaChangeUsageStatistics' as const,
          schemaCoordinate: 'CreateOrderInput',
          topAffectedOperations: [
            {
              __typename: 'SchemaChangeUsageStatisticsAffectedOperation' as const,
              hash: 'a0ec',
              name: 'Products',
              countFormatted: '12',
              percentageFormatted: '100%',
              affectedTargets: null,
            },
          ],
          topAffectedClients: [
            {
              __typename: 'SchemaChangeUsageStatisticsAffectedClient' as const,
              name: 'webapp',
              countFormatted: '12',
              percentageFormatted: '100%',
            },
          ],
          affectedTargets: null,
        },
        affectedAppDeployments: {
          __typename: 'SchemaChangeAffectedAppDeploymentsConnection' as const,
          totalCount: 101,
          edges: [
            {
              __typename: 'SchemaChangeAffectedAppDeploymentEdge' as const,
              cursor: 'deployment-1',
              node: {
                __typename: 'SchemaChangeAffectedAppDeployment' as const,
                id: 'deployment-1',
                name: 'webapp',
                version: '1.0.0',
                activatedAt: '2026-09-20T10:00:00.000Z',
                lastUsed: '2026-09-27T09:00:00.000Z',
                affectedOperations: {
                  __typename: 'SchemaChangeAffectedAppDeploymentOperationsConnection' as const,
                  edges: [
                    {
                      __typename: 'SchemaChangeAffectedAppDeploymentOperationEdge' as const,
                      cursor: 'a0ec',
                      node: {
                        __typename: 'SchemaChangeAffectedAppDeploymentOperation' as const,
                        hash: 'a0ec',
                        name: 'Products',
                      },
                    },
                  ],
                },
                totalAffectedOperations: 1,
              },
            },
          ],
        },
      },
      ChangesBlock_SchemaChangeWithUsageFragment,
    );
    const metadata = makeFragmentData(
      {
        __typename: 'SchemaCheckConditionalBreakingChangeMetadata' as const,
        period: {
          __typename: 'DateRange' as const,
          from: '2026-10-01T10:00:00.000Z',
          to: '2026-10-08T10:00:00.000Z',
        },
        settings: {
          __typename: 'SchemaCheckConditionalBreakingChangeMetadataSettings' as const,
          retentionInDays: 30,
          targets: [
            {
              __typename: 'BreakingChangeMetadataTarget' as const,
              id: 't1',
              slug: 'production',
              target: { __typename: 'Target' as const, id: 't1', slug: 'production' },
            },
          ],
        },
      },
      ChangesBlock_SchemaCheckConditionalBreakingChangeMetadataFragment,
    );
    render(
      <RouterAt path={PATH}>
        <ChangesBlock
          schemaCheckId="check-1"
          changesWithUsage={[change]}
          conditionBreakingChangeMetadata={metadata}
        />
      </RouterAt>,
    );
    const deployments = await screen.findByText('101 deployments');
    const clients = screen.getByText('1 client');
    expect(deployments.parentElement).toBe(clients.parentElement);
    expect(screen.getByText(/changed type/).textContent).toBe(
      'Input field CreateOrderInput.note changed type from String to String!',
    );

    // A deployment links to its operations by the coordinates it was looked up by, not the path.
    fireEvent.click(screen.getByRole('button', { name: /changed type/ }));
    const link = await screen.findByRole('link', { name: 'webapp' });
    expect(new URL(link.getAttribute('href')!, 'http://x').searchParams.get('coordinates')).toBe(
      'CreateOrderInput,CreateOrderInput.note',
    );
    // The live-usage link opens the coordinate the statistics beside it were taken on.
    const insights = screen.getByRole('link', { name: 'production' });
    expect(new URL(insights.getAttribute('href')!, 'http://x').pathname).toBe(
      '/acme/shop/production/insights/schema-coordinate/CreateOrderInput',
    );
  });
});
