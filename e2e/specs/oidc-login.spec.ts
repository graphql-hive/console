import { expect, test } from '../fixtures';
import { expectOrganizationHome } from '../helpers/organization';

test.describe.configure({ mode: 'serial' });

test.describe('oidc', () => {
  test('oidc login for organization via link', async ({ page, seed, auth, oidc }) => {
    const { accessToken, refreshToken, slug } = await seed.seedOrg();
    await auth.useSession({ refreshToken, accessToken });
    await page.goto(`/${slug}`, { waitUntil: 'domcontentloaded' });

    const { loginUrl } = await oidc.createIntegration();
    await page.goto('/logout', { waitUntil: 'commit' });
    await auth.clearSession();
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });

    await oidc.loginWithMockUser({ username: 'test-user', email: 'sam.tailor@gmail.com' });
    await expectOrganizationHome(page, slug);
  });

  test('oidc login with organization slug input', async ({ page, seed, auth, oidc }) => {
    const { accessToken, refreshToken, slug } = await seed.seedOrg();
    await auth.useSession({ refreshToken, accessToken });
    await page.goto(`/${slug}`, { waitUntil: 'domcontentloaded' });

    await oidc.createIntegration();
    await oidc.startSlugLogin(slug);

    await oidc.loginWithMockUser({ username: 'test-user-4', email: 'ann.sailor@gmail.com' });
    await expectOrganizationHome(page, slug);
  });

  test('first time oidc login of non-admin user', async ({ page, seed, auth, oidc }) => {
    const { accessToken, refreshToken, slug } = await seed.seedOrg();
    await auth.useSession({ refreshToken, accessToken });
    await page.goto(`/${slug}`, { waitUntil: 'domcontentloaded' });

    await oidc.createIntegration();
    await oidc.startSlugLogin(slug);

    await oidc.loginWithMockUser({ username: 'test-user-2', email: 'tom.sailor@gmail.com' });
    await expectOrganizationHome(page, slug);
  });

  test('default member role for first time oidc login', async ({ page, seed, auth, oidc }) => {
    const { accessToken, refreshToken, slug } = await seed.seedOrg();
    await auth.useSession({ refreshToken, accessToken });
    await page.goto(`/${slug}`, { waitUntil: 'domcontentloaded' });

    await oidc.createIntegration();
    await page.locator('[data-testid="role-selector-trigger"]').click();
    await page.locator('[data-testid="role-selector-item"]').getByText('Admin').click();

    await oidc.startSlugLogin(slug);
    await oidc.loginWithMockUser({ username: 'test-user-5', email: 'kim.sailor@gmail.com' });

    await expectOrganizationHome(page, slug);
    await expect(page.getByRole('link', { name: 'Members' })).toBeVisible();
  });
});
