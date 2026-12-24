import { stressPeople } from '../people';
import { admin, viewer } from '../roles';
import type { Organization, Project, ProjectType, Role } from '../types';
import { environments, project, small } from './helpers';

const types: ProjectType[] = ['FEDERATION', 'SINGLE', 'STITCHING'];

const regions = ['us-east', 'us-west', 'eu-west', 'eu-central', 'ap-south', 'ap-northeast'];

// Every region in every environment: the longest target list anything has to show.
const everywhere = [
  ...environments,
  ...regions.flatMap(region => environments.map(environment => `${environment}-${region}`)),
];

const longRole: Role = {
  name: 'Regional schema registry maintainer for partner integrations (EMEA)',
  description:
    'Publishes and approves on the partner projects of one region, and nothing anywhere else. Given to contractors for the length of an engagement, then removed by whoever asked for it.',
  permissions: [...viewer.permissions, 'schemaCheck:approve', 'schemaVersion:publish'],
};

const filler = (index: number): Project =>
  small(
    project(
      `service-${String(index).padStart(3, '0')}-internal-platform-tooling`,
      types[index % types.length]!,
      { weeks: 4 + index * 3 },
      Math.round(900_000_000 / (index + 1) ** 2),
      index % 3 === 0 ? 'up' : index % 3 === 1 ? 'steady' : 'down',
      index % 7,
      index % 5 === 0 ? ['production'] : environments,
    ),
    'record',
    ['name: String!', 'revision: Int!'],
  );

/**
 * Not a place anyone works: the longest names, the biggest numbers and the longest lists, to see
 * what gives. Previews only.
 */
export const stressTest: Organization = {
  slug: 'stress-test',
  plan: 'PRO',
  operations: 20_000_000_000,
  previewOnly: true,
  roles: [admin, viewer, longRole],
  members: [
    { person: 'sam', role: 'Admin', owner: true },
    ...stressPeople.map((person, index) => ({
      person: person.key,
      role: index % 4 === 0 ? longRole.name : index % 9 === 0 ? 'Admin' : 'Viewer',
    })),
  ],
  invitations: Array.from({ length: 14 }, (_, index) => ({
    email: `a.very.long.first.name.and.an.even.longer.family.name.${index + 1}@subsidiary.division.stress-test.example`,
    role: 'Viewer',
    sent: { hours: 3 + index * 11 },
  })),
  billing: {
    card: { brand: 'amex', last4: '0005', expMonth: 12, expiresInYears: 4 },
    invoiced: Array.from({ length: 36 }, () => 20_000_000_000),
  },
  projects: [
    // Many targets wait for the newest composition version, and three do not go together on it.
    (() => {
      const about = small(
        project(
          'the-project-with-the-longest-slug-a-project-may-be',
          'FEDERATION',
          { weeks: 310 },
          3_200_000_000,
          'up',
          240,
          everywhere,
        ),
        'reconciliationLedgerEntry',
        ['amountInMinorUnits: Int!', 'counterpartyLegalEntityName: String!', 'settled: Boolean!'],
      );
      const shared =
        'Non-shareable field ReconciliationLedgerEntry.settled is resolved from multiple subgraphs: it is resolved from subgraphs reconciliationledgerentrys and settlements.';
      return {
        ...about,
        targets: about.targets.map((target, index) =>
          target.slug.startsWith('production-') && index < 12
            ? { ...target, upgrade: { errors: [shared] } }
            : index % 3 === 1
              ? { ...target, compositionVersion: 2 }
              : target,
        ),
      };
    })(),
    // Still put together the old way, which the Composition page asks to move off.
    {
      ...small(
        project('legacy-federation', 'FEDERATION', { weeks: 280 }, 41_000_000, 'down', 1),
        'account',
        ['email: String!', 'createdAt: String!'],
      ),
      composition: 'legacy',
    },
    { slug: 'x', type: 'SINGLE', created: { minutes: 1 }, targets: [] },
    ...Array.from({ length: 45 }, (_, index) => filler(index + 1)),
  ],
};
