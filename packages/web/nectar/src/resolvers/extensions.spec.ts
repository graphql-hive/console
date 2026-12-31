import { parse } from 'graphql';
import { createNectar } from '../nectar';
import { admin, viewer } from '../world/roles';
import type { WorldInput } from '../world/world';

const now = new Date('2026-12-16T15:20:00Z');

const Hidden = parse(/* GraphQL */ `
  query Hidden {
    viewerPreferences {
      hiddenItems {
        id
        type
        banner
        organization {
          id
          slug
        }
        target {
          id
          slug
        }
      }
    }
  }
`);
const Show = parse(/* GraphQL */ `
  mutation Show($id: ID!) {
    showHiddenItem(input: { id: $id }) {
      ok {
        preferences {
          hiddenItems {
            id
          }
        }
      }
      error {
        message
      }
    }
  }
`);
const Hide = parse(/* GraphQL */ `
  mutation Hide($input: HideItemInput!) {
    hideItem(input: $input) {
      ok {
        preferences {
          hiddenItems {
            type
            banner
          }
        }
      }
      error {
        message
      }
    }
  }
`);
const Transfer = parse(/* GraphQL */ `
  query Transfer {
    organization(reference: { bySelector: { organizationSlug: "quay" } }) {
      pendingOwnershipTransfer {
        recipient {
          user {
            displayName
          }
        }
        requestedAt
        expiresAt
      }
    }
  }
`);
const Cancel = parse(/* GraphQL */ `
  mutation Cancel {
    cancelOrganizationTransfer(
      input: { organization: { bySelector: { organizationSlug: "quay" } } }
    ) {
      ok {
        organization {
          pendingOwnershipTransfer {
            requestedAt
          }
        }
      }
      error {
        message
      }
    }
  }
`);

const Bands = parse(/* GraphQL */ `
  query Bands($period: DateRangeInput!) {
    target(
      reference: {
        bySelector: {
          organizationSlug: "acme"
          projectSlug: "storefront-api"
          targetSlug: "production"
        }
      }
    ) {
      operationsStats(period: $period) {
        totalRequests
        durationHistogram {
          count
        }
        durationHeatmap(resolution: 6) {
          columns {
            counts
          }
        }
      }
    }
  }
`);

const world = (person: string): WorldInput => ({
  viewer: { person },
  people: [
    { key: 'ada', fullName: 'Ada Brook', displayName: 'Ada', email: 'ada@harbor.example' },
    { key: 'ben', fullName: 'Ben Castell', displayName: 'Ben', email: 'ben@harbor.example' },
  ],
  organizations: [
    {
      slug: 'quay',
      plan: 'HOBBY',
      roles: [admin, viewer],
      members: [
        { person: 'ben', role: 'Admin', owner: true },
        { person: 'ada', role: 'Viewer' },
      ],
      transfer: { to: 'ada', code: 'k3y', asked: { hours: 5 } },
      projects: [],
    },
  ],
});

test('a hidden item shows again, and hiding the same thing twice keeps one', () => {
  const nectar = createNectar({ now });
  const hidden = (nectar.query(Hidden).data as any).viewerPreferences.hiddenItems;
  expect(hidden.map((item: any) => [item.type, item.target?.slug ?? null])).toEqual([
    ['GETTING_STARTED', null],
    ['BANNER', 'production'],
    ['BANNER', 'staging'],
  ]);

  const banner = hidden[1];
  const shown = nectar.mutate(Show, { id: banner.id });
  expect((shown.data as any).showHiddenItem.ok.preferences.hiddenItems).toHaveLength(2);
  expect((nectar.mutate(Show, { id: banner.id }).data as any).showHiddenItem.ok).toBe(null);

  const input = {
    type: 'BANNER',
    banner: banner.banner,
    organizationId: banner.organization.id,
    targetId: banner.target.id,
  };
  nectar.mutate(Hide, { input });
  const again = nectar.mutate(Hide, { input });
  expect((again.data as any).hideItem.ok.preferences.hiddenItems).toHaveLength(3);
  expect(
    (nectar.mutate(Hide, { input: { ...input, targetId: null } }).data as any).hideItem.error,
  ).not.toBe(null);
});

test('only the owner sees a pending transfer, with a day to run, and can cancel it', () => {
  const asked = createNectar({ now, world: world('ada') });
  expect((asked.query(Transfer).data as any).organization.pendingOwnershipTransfer).toBe(null);
  expect((asked.mutate(Cancel).data as any).cancelOrganizationTransfer.ok).toBe(null);

  const owner = createNectar({ now, world: world('ben') });
  expect((owner.query(Transfer).data as any).organization.pendingOwnershipTransfer).toEqual({
    recipient: { user: { displayName: 'Ada' } },
    requestedAt: '2026-12-16T10:20:00.000Z',
    expiresAt: '2026-12-17T10:20:00.000Z',
  });
  expect((owner.mutate(Cancel).data as any).cancelOrganizationTransfer.ok.organization).toEqual({
    pendingOwnershipTransfer: null,
  });
});

test('latency bands add up to the requests, as one histogram and as a heatmap', () => {
  const nectar = createNectar({ now });
  const period = { from: '2026-12-09T15:20:00Z', to: '2026-12-16T15:20:00Z' };
  const stats = (nectar.query(Bands, { period }).data as any).target.operationsStats;
  const sum = (counts: number[]) => counts.reduce((all, one) => all + one, 0);

  expect(stats.totalRequests).toBeGreaterThan(0);
  expect(sum(stats.durationHistogram.map((band: any) => band.count))).toBe(stats.totalRequests);
  const columns = stats.durationHeatmap.columns.map((column: any) => sum(column.counts));
  expect(Math.abs(sum(columns) - stats.totalRequests)).toBeLessThanOrEqual(columns.length);
});
