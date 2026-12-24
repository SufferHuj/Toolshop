import { expect, test } from '@fixtures/index';
import { requireFirst } from '@data/helpers';

test.describe('Products, Categories & Brands API', { tag: ['@api', '@catalog'] }, () => {
  test(
    'validates paginated catalog and product detail contract including specs',
    { tag: ['@smoke'] },
    async ({ productsApi }) => {
      const pageOne = await productsApi.listProducts({ page: 1 });
      expect(pageOne.current_page).toBe(1);
      expect(pageOne.per_page).toBeGreaterThan(0);

      const firstItem = requireFirst(pageOne.data, 'products page 1');

      const detail = await productsApi.getProductById(firstItem.id);
      expect(detail.id).toBe(firstItem.id);
      expect(detail.name).toBe(firstItem.name);
      expect(detail.price).toBe(firstItem.price);
      expect(Array.isArray(detail.specs)).toBe(true);
    },
  );

  test('filters catalog by brand and category consistently', async ({ productsApi }) => {
    const brands = await productsApi.listBrands();
    const targetBrand = requireFirst(brands, 'brands');

    const byBrand = await productsApi.listProducts({ by_brand: targetBrand.id });
    expect(byBrand.data.length).toBeGreaterThan(0);
    for (const product of byBrand.data) {
      expect(product.brand?.id).toBe(targetBrand.id);
    }

    const categories = await productsApi.listCategories();
    const leafCategory =
      categories.find((cat) => cat.parent_id !== null) ?? requireFirst(categories, 'categories');
    const byCategory = await productsApi.listProducts({ by_category: leafCategory.id });
    expect(byCategory.data.length).toBeGreaterThan(0);
    for (const product of byCategory.data) {
      expect(product.category?.id).toBe(leafCategory.id);
    }
  });

  test('searches products by keyword via /products/search', async ({ productsApi }) => {
    const results = await productsApi.searchProducts('Pliers');

    expect(results.data.length).toBeGreaterThan(0);
    for (const item of results.data) {
      expect(`${item.name} ${item.description}`).toMatch(/pliers/i);
    }
  });

  test('returns HTTP 404 for a non-existent product ULID', async ({ productsApi }) => {
    const response = await productsApi.getProductByIdRaw('01ZZZZZZZZZZZZZZZZZZZZZZZZ');
    expect(response.status()).toBe(404);
  });
});
