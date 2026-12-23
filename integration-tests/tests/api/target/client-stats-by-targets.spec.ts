import { formatISO } from 'date-fns/formatISO';
import { subDays } from 'date-fns/subDays';
import { clickHouseInsert } from 'testkit/clickhouse';
import { graphql } from 'testkit/gql';
import { ProjectType, ResourceAssignmentModeType } from 'testkit/gql/graphql';
import { execute } from 'testkit/graphql';
import { initSeed } from '../../../testkit/seed';

const ClientStatsByTargetsQuery = graphql(`
  query ClientStatsByTargets_IntegrationTest($selector: ClientStatsByTargetsInput!) {
    clientStatsByTargets(selector: $selector) {
      edges {
        node {
          name
          count
          percentage
        }
      }
    }
  }
`);

/** Writes requests straight to ClickHouse; the materialized views aggregate them on insert. */
async function insertRequests(args: { targetId: string; clientName: string; count: number }) {
  await clickHouseInsert(`
    INSERT INTO operations (
      target, timestamp, expires_at, hash, ok, errors, duration, client_name, client_version
    )
    SELECT
      '${args.targetId}', now(), now() + INTERVAL 7 DAY, 'some-hash', 1, 0, 1000000,
      '${args.clientName}', '1.0.0'
    FROM numbers(${args.count})
  `);
}

async function readClientStats(args: {
  organizationSlug: string;
  projectSlug: string;
  targetIds: string[];
  authToken: string;
}) {
  const now = new Date();
  const result = await execute({
    document: ClientStatsByTargetsQuery,
    variables: {
      selector: {
        organizationSlug: args.organizationSlug,
        projectSlug: args.projectSlug,
        targetIds: args.targetIds,
        // client stats are aggregated per day, so the period has to include the start of today
        period: { from: formatISO(subDays(now, 2)), to: formatISO(now) },
      },
    },
    authToken: args.authToken,
  }).then(r => r.expectNoGraphQLErrors());

  return result.clientStatsByTargets.edges.map(edge => edge.node);
}

test.concurrent(
  'Query.clientStatsByTargets: does not expose usage of a target in another organization',
  async ({ expect }) => {
    const seed = initSeed();

    const victim = await seed.createOwner();
    const victimOrg = await victim.createOrg();
    const victimProject = await victimOrg.createProject(ProjectType.Single);

    const caller = await seed.createOwner();
    const callerOrg = await caller.createOrg();
    const callerProject = await callerOrg.createProject(ProjectType.Single);

    await insertRequests({
      targetId: victimProject.target.id,
      clientName: 'victim-client',
      count: 3,
    });
    await insertRequests({
      targetId: callerProject.target.id,
      clientName: 'caller-client',
      count: 1,
    });

    const stats = await readClientStats({
      organizationSlug: callerOrg.organization.slug,
      projectSlug: callerProject.project.slug,
      targetIds: [callerProject.target.id, victimProject.target.id],
      authToken: caller.ownerToken,
    });

    // the percentage would also reveal the request volume of the other target
    expect(stats).toEqual([{ name: 'caller-client', count: 1, percentage: 100 }]);
  },
);

test.concurrent(
  'Query.clientStatsByTargets: does not expose usage of a project the member has no access to',
  async ({ expect }) => {
    const { createOrg } = await initSeed().createOwner();
    const { organization, createProject, inviteAndJoinMember } = await createOrg();
    const accessibleProject = await createProject(ProjectType.Single);
    const restrictedProject = await createProject(ProjectType.Single);

    const { member, memberToken, createMemberRole, assignMemberRole } = await inviteAndJoinMember();
    const role = await createMemberRole(['organization:describe', 'project:describe']);
    await assignMemberRole({
      roleId: role.id,
      userId: member.user.id,
      resources: {
        mode: ResourceAssignmentModeType.Granular,
        projects: [
          {
            projectId: accessibleProject.project.id,
            targets: { mode: ResourceAssignmentModeType.All },
          },
        ],
      },
    });

    await insertRequests({
      targetId: restrictedProject.target.id,
      clientName: 'restricted-client',
      count: 3,
    });
    await insertRequests({
      targetId: accessibleProject.target.id,
      clientName: 'accessible-client',
      count: 1,
    });

    const stats = await readClientStats({
      organizationSlug: organization.slug,
      projectSlug: accessibleProject.project.slug,
      targetIds: [accessibleProject.target.id, restrictedProject.target.id],
      authToken: memberToken,
    });

    expect(stats).toEqual([{ name: 'accessible-client', count: 1, percentage: 100 }]);
  },
);
