import { test, type Page } from '@playwright/test';
import { env } from '@config/env';
import {
  paginatedProductsSchema,
  productDetailSchema,
  type PaginatedProducts,
  type ProductDetail,
} from '@api/schemas/product.schema';

const API_ORIGIN = new URL(env.API_URL).origin;
const UI_ORIGIN = new URL(env.UI_URL).origin;

function buildCorsJsonHeaders(): Record<string, string> {
  return {
    'access-control-allow-origin': UI_ORIGIN,
    'access-control-allow-credentials': 'true',
    'content-type': 'application/json',
  };
}

export function isProductsCatalogApiUrl(url: URL): boolean {
  return url.origin === API_ORIGIN && url.pathname === '/products';
}

export function isProductDetailApiUrl(productId: string): (url: URL) => boolean {
  return (url: URL) => url.origin === API_ORIGIN && url.pathname === `/products/${productId}`;
}

export async function mockEmptyCatalog(page: Page): Promise<void> {
  const emptyPayload: PaginatedProducts = paginatedProductsSchema.parse({
    current_page: 1,
    data: [],
    from: null,
    last_page: 1,
    per_page: 9,
    to: null,
    total: 0,
  });

  await test.step('Mock: fulfill /products API with contract-validated empty catalog', async () => {
    await page.route(isProductsCatalogApiUrl, async (route) => {
      if (route.request().method() === 'OPTIONS') {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 200,
        headers: buildCorsJsonHeaders(),
        body: JSON.stringify(emptyPayload),
      });
    });
  });
}

export async function mockTransientCatalogError(
  page: Page,
  options: { status?: number; failCount?: number } = {},
): Promise<void> {
  const status = options.status ?? 500;
  const failCount = options.failCount ?? 1;
  let remainingFailures = failCount;

  await test.step(`Mock: return HTTP ${status} on /products for ${failCount} request(s)`, async () => {
    await page.route(isProductsCatalogApiUrl, async (route) => {
      if (route.request().method() === 'OPTIONS') {
        await route.continue();
        return;
      }
      if (remainingFailures > 0) {
        remainingFailures -= 1;
        await route.fulfill({
          status,
          headers: buildCorsJsonHeaders(),
          body: JSON.stringify({ message: 'Simulated upstream catalog outage' }),
        });
        return;
      }
      await route.continue();
    });
  });
}

export async function patchProductDetailResponse(
  page: Page,
  productId: string,
  patch: Partial<ProductDetail>,
): Promise<void> {
  await test.step(`Mock: fetch real /products/${productId} and patch fields`, async () => {
    await page.route(isProductDetailApiUrl(productId), async (route) => {
      if (route.request().method() === 'OPTIONS') {
        await route.continue();
        return;
      }
      const response = await route.fetch();
      const rawJson: unknown = await response.json();
      const original = productDetailSchema.parse(rawJson);
      const patched = productDetailSchema.parse({ ...original, ...patch });

      await route.fulfill({
        response,
        json: patched,
      });
    });
  });
}

export interface HeldCatalogGate {
  waitUntilIntercepted: Promise<void>;
  release: () => void;
}

export async function holdCatalogResponse(page: Page): Promise<HeldCatalogGate> {
  let markIntercepted: () => void = () => {};
  let releaseRequest: () => void = () => {};

  const waitUntilIntercepted = new Promise<void>((resolve) => {
    markIntercepted = resolve;
  });
  const releasePromise = new Promise<void>((resolve) => {
    releaseRequest = resolve;
  });

  let interceptedOnce = false;

  await test.step('Mock: register deterministic in-flight gate on /products', async () => {
    await page.route(isProductsCatalogApiUrl, async (route) => {
      if (route.request().method() === 'OPTIONS' || interceptedOnce) {
        await route.continue();
        return;
      }
      interceptedOnce = true;
      markIntercepted();
      await releasePromise;
      await route.continue();
    });
  });

  return {
    waitUntilIntercepted,
    release: releaseRequest,
  };
}
