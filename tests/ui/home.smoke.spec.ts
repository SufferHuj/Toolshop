import { expect, test } from '@fixtures/index';

test.describe('Toolshop UI Infrastructure Smoke', { tag: ['@smoke', '@ui'] }, () => {
  test('Home page loads catalog with product cards via Page Object', async ({ homePage }) => {
    await homePage.open();

    await expect(homePage.page).toHaveTitle(/Practice Software Testing - Toolshop/i);
    await expect(homePage.catalog.allCards.first()).toBeVisible();
  });
});
