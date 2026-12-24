import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const period = { from: '2026-12-09T15:20:00Z', to: '2026-12-16T15:20:00Z' };
const organization = { bySelector: { organizationSlug: 'acme' } };

const Home = parse(/* GraphQL */ `
  query Home($period: DateRangeInput!) {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      viewerDashboard {
        isDefault
        blocks {
          id
          kind
          size
          style
          target {
            slug
          }
        }
      }
      usageSummary(period: $period) {
        totalRequests
        totalFailures
        totalOperations
        duration {
          p95
        }
      }
      projects {
        edges {
          node {
            totalRequests(period: $period)
          }
        }
      }
    }
  }
`);
const Update = parse(/* GraphQL */ `
  mutation Update($input: UpdateViewerDashboardInput!) {
    updateViewerDashboard(input: $input) {
      ok {
        dashboard {
          isDefault
          blocks {
            kind
            size
          }
        }
      }
      error {
        message
      }
    }
  }
`);

test('the week across the organization is the sum of its projects', () => {
  const { data, errors } = createNectar({ now }).query<any>(Home, { period });
  expect(errors).toBeUndefined();
  const { usageSummary, projects } = data.organization;
  const summed = projects.edges.reduce(
    (sum: number, edge: any) => sum + edge.node.totalRequests,
    0,
  );
  expect(Math.abs(usageSummary.totalRequests - summed)).toBeLessThanOrEqual(projects.edges.length);
  expect(usageSummary.totalFailures).toBeLessThan(usageSummary.totalRequests);
  expect(usageSummary.duration.p95).toBeGreaterThan(0);
});

test('a layout is the default until it is changed, and always keeps Needs attention', () => {
  const nectar = createNectar({ now });
  const start = nectar.query<any>(Home, { period }).data.organization.viewerDashboard;
  expect(start.isDefault).toBe(true);
  expect(start.blocks.map((block: any) => block.kind)).toEqual([
    'attention',
    'week',
    'requests',
    'latency',
    'clients',
    'members',
    'usage',
    'exports',
    'settings',
  ]);
  expect(start.blocks[3].target).not.toBeNull();

  const without = nectar.mutate<any>(Update, {
    input: { organization, blocks: [{ kind: 'week', size: 'FULL', style: 'OPEN' }] },
  }).data.updateViewerDashboard;
  expect(without.ok).toBeNull();

  const changed = nectar.mutate<any>(Update, {
    input: {
      organization,
      blocks: [
        { id: start.blocks[0].id, kind: 'attention', size: 'L', style: 'PANEL' },
        { kind: 'week', size: 'FULL', style: 'OPEN' },
      ],
    },
  }).data.updateViewerDashboard.ok.dashboard;
  expect(changed).toEqual({
    isDefault: false,
    blocks: [
      { kind: 'attention', size: 'L' },
      { kind: 'week', size: 'FULL' },
    ],
  });
});
