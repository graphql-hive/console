import { expect, type Page } from '@playwright/test';

export async function expectOrganizationHome(page: Page, slug: string) {
  await page.waitForURL(new RegExp(`/${slug}(?:$|[/?#])`));
  await expect(page.getByText(slug).first()).toBeVisible();
}
