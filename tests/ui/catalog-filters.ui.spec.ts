import { expect, test } from '@fixtures/index';
import { requireFirst } from '@data/helpers';

test.describe('Catalog Search, Filters & Product Details UI', { tag: ['@ui', '@catalog'] }, () => {
  test('searches products by keyword and resets catalog view', async ({
    homePage,
    productsApi,
  }) => {
    const apiSearch = await productsApi.searchProducts('Pliers');
    const expectedSearchNames = apiSearch.data.map((item) => item.name);

    await homePage.open();
    await expect(homePage.catalog.allCards.first()).toBeVisible();
    const initialCount = await homePage.catalog.allCards.count();

    await homePage.filters.searchByKeyword('Pliers');
    await expect(homePage.catalog.cardNames).toHaveText(expectedSearchNames);
    for (const name of expectedSearchNames) {
      expect(name).toMatch(/pliers/i);
    }

    await homePage.filters.resetSearch();
    await expect(homePage.filters.searchInput).toHaveValue('');
    await expect(homePage.catalog.allCards).toHaveCount(initialCount);
  });

  test('matches UI brand filter results with backend API catalog', async ({
    homePage,
    productsApi,
  }) => {
    const brands = await productsApi.listBrands();
    const targetBrand = requireFirst(brands, 'brands');
    const apiFiltered = await productsApi.listProducts({ by_brand: targetBrand.id, page: 1 });
    const expectedNames = apiFiltered.data.map((item) => item.name);

    await homePage.open();
    await expect(homePage.catalog.allCards.first()).toBeVisible();

    await homePage.filters.filterByBrand(targetBrand.id);
    await expect(homePage.catalog.cardNames).toHaveText(expectedNames);
  });

  test('displays accurate product details and updates header cart badge on add', async ({
    productDetailsPage,
    productsApi,
  }) => {
    const targetProduct = await productsApi.findFirstInStockProduct();

    await productDetailsPage.openProduct(targetProduct.id);
    await expect(productDetailsPage.productName).toHaveText(targetProduct.name);
    await expect(productDetailsPage.unitPrice).toHaveText(targetProduct.price.toFixed(2));

    await productDetailsPage.addQuantityToCart(2);
    await expect(productDetailsPage.header.cartQuantityBadge).toHaveText('2');
  });
});
