import { expect, test } from '@fixtures/index';
import {
  holdCatalogResponse,
  isProductsCatalogApiUrl,
  mockEmptyCatalog,
  mockTransientCatalogError,
  patchProductDetailResponse,
} from '@mocks/network.mocks';

test.describe('Catalog UI Resilience & Network Mocking', { tag: ['@mock', '@ui'] }, () => {
  test('renders explicit empty state when /products returns zero items', async ({ homePage }) => {
    await mockEmptyCatalog(homePage.page);

    await homePage.open();

    await expect(homePage.catalog.noResultsBanner).toBeVisible();
    await expect(homePage.catalog.noResultsBanner).toHaveText(/There are no products found/i);
    await expect(homePage.catalog.allCards).toHaveCount(0);
  });

  test('degrades gracefully on transient HTTP 500 without uncaught errors and recovers on reload', async ({
    homePage,
  }) => {
    const uncaughtErrors: string[] = [];
    homePage.page.on('pageerror', (err) => uncaughtErrors.push(err.message));

    await mockTransientCatalogError(homePage.page, { status: 500, failCount: 1 });

    const failedResponsePromise = homePage.page.waitForResponse(
      (res) => isProductsCatalogApiUrl(new URL(res.url())) && res.status() === 500,
    );
    await homePage.open();
    await failedResponsePromise;

    await expect(homePage.header.homeLink).toBeVisible();
    await expect(homePage.filters.searchInput).toBeVisible();
    await expect(homePage.catalog.allCards).toHaveCount(0);
    expect(uncaughtErrors).toHaveLength(0);

    // Subsequent reload hits real backend (failCount=1 exhausted) and restores catalog
    await homePage.page.reload();
    await expect(homePage.catalog.allCards.first()).toBeVisible();
    expect(uncaughtErrors).toHaveLength(0);
  });

  test('disables Add to Cart and shows Out of Stock badge when live product payload is patched', async ({
    productsApi,
    productDetailsPage,
  }) => {
    const realProduct = await productsApi.findFirstInStockProduct();

    await patchProductDetailResponse(productDetailsPage.page, realProduct.id, {
      name: 'Patched Out-of-Stock Wrench',
      price: 999.99,
      in_stock: false,
    });

    await productDetailsPage.openProduct(realProduct.id);

    await expect(productDetailsPage.productName).toHaveText('Patched Out-of-Stock Wrench');
    await expect(productDetailsPage.unitPrice).toHaveText('999.99');
    await expect(productDetailsPage.outOfStockBadge).toBeVisible();
    await expect(productDetailsPage.addToCartButton).toBeDisabled();
  });

  test('keeps shell interactive while /products is held in-flight and renders once released', async ({
    homePage,
  }) => {
    const gate = await holdCatalogResponse(homePage.page);

    await homePage.page.goto('/', { waitUntil: 'domcontentloaded' });
    await gate.waitUntilIntercepted;

    try {
      // Verify UI shell is responsive while catalog request is still pending in-flight
      await expect(homePage.header.homeLink).toBeVisible();
      await expect(homePage.filters.searchInput).toBeEditable();
      await expect(homePage.catalog.allCards).toHaveCount(0);
    } finally {
      gate.release();
    }

    await expect(homePage.catalog.allCards.first()).toBeVisible();
  });
});
