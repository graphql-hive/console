import Redis from 'ioredis-mock';
import 'reflect-metadata';
import { afterEach, expect, test, vi } from 'vitest';
import { NoopLogger } from '../../shared/providers/logger';
import { RedisRateLimiter } from '../../shared/providers/redis-rate-limiter';
import { ClientIPHeaderName, RateLimitConfig } from '../../shared/providers/tokens';
import { OrganizationManager } from './organization-manager';

afterEach(() => {
  vi.useRealTimers();
});

test('invites are rate limited per organization once the caller is authorized', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const logger = new NoopLogger();
  const organization = { id: 'org-1', name: 'Org' };
  const session = { assertPerformAction: vi.fn(async () => {}) };
  const manager = new OrganizationManager(
    logger,
    {
      getOrganization: vi.fn(async () => organization),
      deleteOrganizationInvitationByEmail: vi.fn(async () => null),
      createOrganizationInvitation: vi.fn(async () => ({
        organizationId: organization.id,
        email: 'jane@example.com',
        code: 'code',
        createdAt: '2026-01-01T00:00:00.000Z',
      })),
      completeGetStartedStep: vi.fn(async () => {}),
    } as any,
    session as any,
    {} as any,
    { record: vi.fn(async () => {}) } as any,
    {} as any,
    {} as any,
    {} as any,
    { scheduleTask: vi.fn(async () => {}) } as any,
    {
      findViewerRoleByOrganizationId: vi.fn(async () => ({
        id: 'role-1',
        organizationId: organization.id,
      })),
    } as any,
    { findOrganizationMembershipByEmail: vi.fn(async () => null) } as any,
    {} as any,
    {} as any,
    new RedisRateLimiter(
      new Redis() as any,
      new RateLimitConfig({ bypassKey: null }),
      new ClientIPHeaderName(null),
      logger,
    ),
    'http://localhost:3000',
    {
      resolveOrganizationReference: vi.fn(async (args: { reference: { byId: string } }) => ({
        organizationId: args.reference.byId,
      })),
    } as any,
    {} as any,
  );
  const invite = (ip: string, organizationId = organization.id) =>
    manager.inviteByEmail(
      {
        organization: { byId: organizationId },
        email: 'jane@example.com',
        role: null,
        resources: null,
      },
      { ip, headers: {} } as any,
    );

  session.assertPerformAction.mockRejectedValue(new Error('denied'));
  await Promise.allSettled(Array.from({ length: 31 }, () => invite('10.0.0.1')));
  session.assertPerformAction.mockResolvedValue(undefined);
  await expect(invite('10.0.0.1')).resolves.toHaveProperty('ok');

  await Promise.allSettled(Array.from({ length: 29 }, () => invite('10.0.0.1')));
  await expect(invite('10.0.0.2')).resolves.toHaveProperty('error');
  await expect(invite('10.0.0.2', 'org-2')).resolves.toHaveProperty('ok');

  vi.advanceTimersByTime(60_000);
  await expect(invite('10.0.0.1')).resolves.toHaveProperty('ok');
});
