import { test, type Locator, type Page } from '@playwright/test';

export class ProductCardComponent {
  public readonly allCards: Locator;
  public readonly cardNames: Locator;
  public readonly cardPrices: Locator;
  public readonly noResultsBanner: Locator;

  constructor(private readonly page: Page) {
    this.allCards = page.locator('a[data-test^="product-"]');
    this.cardNames = page.getByTestId('product-name');
    this.cardPrices = page.getByTestId('product-price');
    this.noResultsBanner = page.getByTestId('no-results');
  }

  public cardById(productId: string): Locator {
    return this.page.getByTestId(`product-${productId}`);
  }

  public async openById(productId: string): Promise<void> {
    await test.step(`Catalog: open product card ${productId}`, async () => {
      await this.cardById(productId).click();
    });
  }
}
