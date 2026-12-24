import { test, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductDetailsPage extends BasePage {
  protected override readonly pagePath = '/product';
  public readonly productName: Locator;
  public readonly unitPrice: Locator;
  public readonly quantityInput: Locator;
  public readonly increaseQuantityButton: Locator;
  public readonly decreaseQuantityButton: Locator;
  public readonly addToCartButton: Locator;
  public readonly outOfStockBadge: Locator;
  public readonly specsTable: Locator;

  constructor(page: Page) {
    super(page);
    this.productName = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.quantityInput = page.getByTestId('quantity');
    this.increaseQuantityButton = page.getByTestId('increase-quantity');
    this.decreaseQuantityButton = page.getByTestId('decrease-quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
    this.outOfStockBadge = page.getByTestId('out-of-stock');
    this.specsTable = page.getByTestId('product-specs');
  }

  public async openProduct(productId: string): Promise<void> {
    await this.open(`/product/${productId}`);
  }

  public async addQuantityToCart(quantity: number): Promise<void> {
    await test.step(`ProductDetails: add ${quantity} item(s) to cart`, async () => {
      await this.quantityInput.fill(String(quantity));
      await Promise.all([
        this.page.waitForResponse(
          (res) =>
            /\/carts\/[a-zA-Z0-9]+$/.test(new URL(res.url()).pathname) &&
            res.request().method() === 'POST' &&
            res.ok(),
        ),
        this.addToCartButton.click(),
      ]);
    });
  }
}
