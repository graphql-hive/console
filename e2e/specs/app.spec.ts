import { expect, test } from '../fixtures';
import { generateRandomSlug, getUserData } from '../helpers/data';

test.describe.configure({ mode: 'serial' });

test.describe('basic user flow', () => {
  test('should be visitable', async ({ page }) => {
    await page.goto('/');
  });

  test('should redirect anon to auth', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/auth\/sign-in\?redirectToPath=/);
  });

  test('should sign up', async ({ auth }) => {
    await auth.signup(getUserData());
  });

  test('should log in', async ({ auth }) => {
    const user = getUserData();

    await auth.signup(user);
    await auth.clearSession();
    await auth.login(user);
  });

  test('should log in and log out', async ({ page, auth, app }) => {
    const user = getUserData();

    await auth.signup(user);
    await auth.clearSession();
    await auth.login(user);
    await app.createOrganization(generateRandomSlug());

    await page.locator('[data-testid="user-menu-trigger"]').click();
    await page.locator('[data-testid="user-menu-logout"]').click();
    await expect(page).toHaveURL(/\/auth\/sign-in\?redirectToPath=/);
  });
});

test('create organization', async ({ app }) => {
  await app.createUserAndOrganization(getUserData(), generateRandomSlug());
});
