import { expect, test } from '../fixtures';
import { getUserData } from '../helpers/data';
import { expectOrganizationHome } from '../helpers/organization';

test.describe.configure({ mode: 'serial' });

test.describe('oidc', () => {
  test('oidc account linking with existing emailpassword user', async ({
    page,
    seed,
    auth,
    oidc,
  }) => {
    const email = 'hive.sis@gmail.com';
    await seed.purgeUserByEmail(email);

    const { accessToken, refreshToken, slug } = await seed.seedOrg();
    await auth.useSession({ refreshToken, accessToken });
    await page.goto(`/${slug}`, { waitUntil: 'domcontentloaded' });

    await oidc.createIntegration();
    await page.goto('/logout', { waitUntil: 'commit' });
    await auth.clearSession();

    const now = Date.now();
    const memberData = {
      ...getUserData(),
      email,
    };
    await page.goto('/auth/sign-up', { waitUntil: 'domcontentloaded' });
    await auth.fillSignUpFormAndSubmit(memberData);
    const verifyEmail = page.getByText('Verify your email address');
    const createOrganization = page.getByText('Create an organization');
    await expect(verifyEmail.or(createOrganization)).toBeVisible();

    if (await verifyEmail.isVisible()) {
      const confirmationPath = await seed.getEmailConfirmationLink({ email, now });
      await page.goto(confirmationPath, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Success!')).toBeVisible();
      await page.locator('[data-button-verify-email-continue]').click();
    }

    await page.goto('/logout', { waitUntil: 'commit' });
    await auth.clearSession();

    // The OIDC identity asserts the email of the existing account, so it is not linked until the
    // owner confirms it.
    const oidcLoginStartedAt = Date.now();
    await oidc.startSlugLogin(slug);
    await oidc.loginWithMockUser({ username: 'test-user-6', email, verifyEmail: false });
    await expect(page.getByText('Confirm the new sign-in method')).toBeVisible();

    // The owner opens the link from the email in another tab, signs in and confirms.
    const confirmationPath = await seed.getAccountLinkConfirmationLink({
      email,
      now: oidcLoginStartedAt,
    });
    const confirmationPage = await page.context().newPage();
    await confirmationPage.goto(confirmationPath, { waitUntil: 'domcontentloaded' });
    // Signed out, so the link goes through sign-in and returns to the confirmation afterwards.
    await expect(confirmationPage.getByText('Sign in to confirm')).toBeVisible();
    const signInForm = confirmationPage.locator('form').first();
    await signInForm.locator('input[name="email"]').fill(memberData.email);
    await signInForm.locator('input[name="password"]').fill(memberData.password);
    await signInForm.evaluate(formElement => (formElement as HTMLFormElement).requestSubmit());
    await confirmationPage.locator('[data-button-confirm-account-link]').click();
    await expect(confirmationPage.getByText('Sign-in method added')).toBeVisible();
    await confirmationPage.close();

    // The first tab learns about the confirmation and signs in with OIDC again.
    await expect(page.getByText('Sign-in method added')).toBeVisible({ timeout: 20_000 });
    await page.locator('[data-button-account-link-sign-in-again]').click();
    // The identity provider may still have a session and skip its login form.
    const idpLoginForm = page.locator('#Input_Username');
    await Promise.race([
      idpLoginForm.waitFor({ timeout: 15_000 }).catch(() => undefined),
      page
        .waitForURL(url => url.pathname === `/${slug}`, { timeout: 15_000 })
        .catch(() => undefined),
    ]);
    if (await idpLoginForm.isVisible()) {
      await oidc.loginWithMockUser({ username: 'test-user-6', email, verifyEmail: false });
    }
    await expectOrganizationHome(page, slug);

    await page.goto('/logout', { waitUntil: 'commit' });
    await auth.clearSession();
    await page.goto('/auth/sign-in', { waitUntil: 'domcontentloaded' });
    await auth.fillSignInFormAndSubmit(memberData);

    await expectOrganizationHome(page, slug);
  });

  test('oidc login for invalid url shows correct error message', async ({ page, auth }) => {
    await auth.clearSession();
    await page.goto('/auth/oidc?id=invalid', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-testid="auth-card-header-description"]')).toContainText(
      'Something went wrong. Please try again',
    );
  });

  test.describe('requireInvitation', () => {
    test('oidc user cannot join the org without invitation', async ({ page, seed, auth, oidc }) => {
      const { accessToken, refreshToken, slug } = await seed.seedOrg();
      await auth.useSession({ refreshToken, accessToken });
      await page.goto(`/${slug}`, { waitUntil: 'domcontentloaded' });

      await oidc.createIntegration();
      await page.locator('[data-testid="oidc-require-invitation-toggle"]').click();
      await expect(
        page.getByText('OIDC restrictions updated successfully', { exact: true }).first(),
      ).toBeVisible();

      await oidc.startSlugLogin(slug);
      await oidc.loginWithMockUser({ username: 'test-user-7', verifyEmail: false });

      await expect(page.locator(`a[href="/${slug}"]`)).not.toBeVisible();
      await expect(page.getByText('Sign in not allowed.')).toBeVisible();
    });

    test('oidc user can join the org with an invitation', async ({ page, seed, auth, oidc }) => {
      const { accessToken, refreshToken, slug } = await seed.seedOrg();
      await auth.useSession({ refreshToken, accessToken });
      await page.goto(`/${slug}`, { waitUntil: 'domcontentloaded' });

      await oidc.createIntegration();
      await page.goto(`/${slug}/view/members/invitations`, {
        waitUntil: 'domcontentloaded',
      });
      await page.locator('button[data-testid="send-invite-trigger"]').click();
      await page.locator('input[name="email"]').fill('lee.sailor@gmail.com');
      await page.locator('button[data-testid="role-selector-trigger"]').click();
      await page.locator('[data-testid="role-selector-item"]').getByText('Admin').click();
      await page.locator('button[type="submit"]').click();
      await expect(page.locator('.container table')).toContainText('lee.sailor@gmail.com');

      await oidc.startSlugLogin(slug);
      await oidc.loginWithMockUser({ username: 'test-user-8', email: 'lee.sailor@gmail.com' });

      await expectOrganizationHome(page, slug);
      await expect(page.getByText('not invited')).not.toBeVisible();

      await page.goto(`/${slug}/view/members`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('tr').filter({ hasText: 'lee.sailor@gmail.com' })).toContainText(
        'Admin',
      );
    });
  });
});

test.describe('oidc domain verification', () => {
  test.beforeEach(async ({ auth, seed }) => {
    await auth.clearSession();
    await seed.purgeOIDCDomains();
  });

  test('registering a domain does not require email verification', async ({
    page,
    seed,
    auth,
    oidc,
  }) => {
    const { accessToken, refreshToken, slug } = await seed.seedOrg();
    await auth.useSession({ refreshToken, accessToken });
    await page.goto(`/${slug}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Settings')).toBeVisible();

    const { loginUrl, organizationSlug } = await oidc.createIntegration();
    await page.locator('[data-button-add-new-domain]').click();
    await page.locator('input[name="domainName"]').fill('buzzcheck.dev');
    await page.locator('[data-button-next-verify-domain-ownership]').click();

    await seed.forgeOIDCDNSChallenge(organizationSlug);
    await page.locator('[data-button-next-complete]').click();
    await expect(page.getByText('successfully verified')).toBeVisible();
    await page
      .getByRole('dialog', { name: /Complete buzzcheck\.dev/ })
      .getByRole('button', { name: 'Close' })
      .first()
      .click();

    await page.goto('/logout', { waitUntil: 'commit' });
    await auth.clearSession();
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
    await oidc.loginWithMockUser({
      username: 'test-user-3',
      verifyEmail: false,
    });

    await expectOrganizationHome(page, organizationSlug);
  });
});
