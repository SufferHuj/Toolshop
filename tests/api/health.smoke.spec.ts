import { expect, test } from '@fixtures/index';

test.describe('Toolshop API Infrastructure Smoke', { tag: ['@smoke', '@api'] }, () => {
  test('GET /status matches status contract and version 5.0', async ({ productsApi }) => {
    const status = await productsApi.getStatus();

    expect(status.app_name).toBe('Toolshop');
    expect(status.version).toMatch(/^5\./);
  });

  test('GET /products returns seeded paginated catalog', async ({ productsApi }) => {
    const catalog = await productsApi.listProducts();

    expect(catalog.data.length).toBeGreaterThan(0);
    expect(catalog.total).toBeGreaterThanOrEqual(catalog.data.length);
  });
});
