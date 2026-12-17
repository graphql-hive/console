import { parse } from 'graphql';
import { createNectar } from './nectar';
import { auditTypes } from './world/events';
import {
  accessTokenPermissionGroups,
  levelOf,
  memberPermissionGroups,
  permissionLevels,
} from './world/permission-groups';
import { policyRules } from './world/policy-rules';
import { permissions } from './world/roles';
import {
  formatCount,
  formatPercentage,
  includedOperations,
  retentionBoundary,
  retentionDays,
} from './world/traffic';

// Nectar copies a few of the API's rules by hand. These specs read the API's own source and fail
// when a copy has fallen behind. The API is loaded by path at run time, so nectar's typecheck does
// not take the API's sources in, and each use says what it expects to find.
const api = <Module>(path: string) =>
  import(
    /* @vite-ignore */ new URL(`../../../services/api/src/${path}`, import.meta.url).href
  ) as Promise<Module>;

test("the permissions a role can hold are the API's", async () => {
  const theirs = await api<{
    permissions: { assignable: ReadonlySet<string>; default: ReadonlySet<string> };
  }>('modules/organization/lib/organization-member-permissions.ts');

  expect([...permissions].sort()).toEqual(
    [...theirs.permissions.assignable, ...theirs.permissions.default].sort(),
  );
});

test("the permission groups of a member role, and each permission's level, are the API's", async () => {
  const theirs = await api<{ permissionGroups: unknown }>(
    'modules/organization/lib/organization-member-permissions.ts',
  );
  const authz = await api<{
    allPermissions: readonly string[];
    getPermissionGroup(permission: string): string;
  }>('modules/auth/lib/authz.ts');
  const level = { organization: 'ORGANIZATION', project: 'PROJECT', target: 'TARGET' };

  expect(memberPermissionGroups).toEqual(theirs.permissionGroups);
  expect(Object.values(permissionLevels).flat().sort()).toEqual([...authz.allPermissions].sort());
  for (const permission of authz.allPermissions) {
    const expected =
      { ...level, service: 'SERVICE', appDeployment: 'APP_DEPLOYMENT' }[
        authz.getPermissionGroup(permission)
      ] ?? '';
    expect(levelOf(permission), permission).toBe(expected);
  }
});

test("the permission groups of an access token are the API's", async () => {
  const theirs = await api<{ permissionGroups: unknown }>(
    'modules/organization/lib/organization-access-token-permissions.ts',
  );

  expect(accessTokenPermissionGroups).toEqual(theirs.permissionGroups);
});

test("the lint rules of a schema policy are the policy service's", async () => {
  const service = <Module>(path: string) =>
    import(
      /* @vite-ignore */ new URL(`../../../services/policy/src/${path}`, import.meta.url).href
    ) as Promise<Module>;
  type Rule = { meta: { schema: unknown; docs?: Record<string, unknown> } };
  const { RELEVANT_RULES } = await service<{ RELEVANT_RULES: [string, Rule][] }>('rules.ts');
  const { normalizeAjvSchema } = await service<{ normalizeAjvSchema(schema: unknown): unknown }>(
    'policy.ts',
  );

  const theirs = RELEVANT_RULES.map(([name, rule]) => ({
    name,
    description: rule.meta.docs?.description || '',
    recommended: rule.meta.docs?.recommended ?? false,
    url: rule.meta.docs?.url,
    schema: normalizeAjvSchema(rule.meta.schema),
  }));
  expect(policyRules).toEqual(JSON.parse(JSON.stringify(theirs)));
});

test('a project slug is refused for the same reasons, in the same words', async () => {
  const { ProjectSlugModel } = await api<{
    ProjectSlugModel: {
      safeParse(slug: string): { success: boolean; error?: { issues: { message: string }[] } };
    };
  }>('modules/project/validation.ts');
  const create = parse(/* GraphQL */ `
    mutation ($slug: String!) {
      createProject(
        input: {
          organization: { bySelector: { organizationSlug: "acme" } }
          slug: $slug
          type: SINGLE
        }
      ) {
        error {
          inputErrors {
            slug
          }
        }
      }
    }
  `);

  for (const slug of ['', 'a'.repeat(51), 'Has Capitals', 'under_score', 'view', 'fine-1']) {
    const theirs = ProjectSlugModel.safeParse(slug).error?.issues[0]?.message ?? null;
    const { data } = createNectar().mutate<{
      createProject: { error: { inputErrors: { slug: string | null } } | null };
    }>(create, { slug });
    expect(data?.createProject.error?.inputErrors.slug ?? null, `slug "${slug}"`).toBe(theirs);
  }
});

test('counts and percentages are written for people the way the API writes them', async () => {
  const theirs = await api<{
    formatNumber(value: number): string;
    formatPercentage(value: number): string;
  }>('modules/schema/lib/number-formatting.ts');

  for (const value of [0, 7, 999, 1000, 7900, 322_428, 1_200_000, 3_400_000_000]) {
    expect(formatCount(value), `count ${value}`).toBe(theirs.formatNumber(value));
  }
  for (const value of [0, 0.004, 0.01, 0.4, 29.806, 100]) {
    expect(formatPercentage(value), `percentage ${value}`).toBe(theirs.formatPercentage(value));
  }
});

test('each plan keeps usage, and includes operations, as the API says', async () => {
  const { USAGE_DEFAULT_LIMITATIONS } = await api<{
    USAGE_DEFAULT_LIMITATIONS: Record<string, { retention: number; operations: number }>;
  }>('modules/commerce/constants.ts');
  const theirs = (key: 'retention' | 'operations') =>
    Object.fromEntries(
      Object.entries(USAGE_DEFAULT_LIMITATIONS).map(([plan, limits]) => [plan, limits[key]]),
    );

  expect(retentionDays).toEqual(theirs('retention'));
  expect(includedOperations).toEqual(theirs('operations'));
});

test("the earliest moment a usage read may start from is the API's", async () => {
  const theirs = await api<{
    retentionBoundary(args: { now: Date; retentionInDays: number }): Date;
  }>('modules/operations/lib/usage-retention.ts');

  for (const moment of ['2026-12-01T00:05:00Z', '2026-11-30T23:59:00Z', '2026-03-09T12:00:00Z']) {
    const now = new Date(moment);
    expect(retentionBoundary(now, 'PRO'), moment).toBe(
      theirs.retentionBoundary({ now, retentionInDays: 90 }).getTime(),
    );
  }
});

test("the audit event types are the API's", async () => {
  const theirs = await api<{
    AuditLogModel: { options: ReadonlyArray<{ shape: { eventType: { value: string } } }> };
  }>('modules/audit-logs/providers/audit-logs-types.ts');

  expect([...auditTypes].sort()).toEqual(
    theirs.AuditLogModel.options.map(option => option.shape.eventType.value).sort(),
  );
});
