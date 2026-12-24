import { expect, test, type Locator, type Page } from '@playwright/test';
import { postcodeLookupSchema } from '@api/schemas/common.schema';
import { BasePage } from './BasePage';

export class CheckoutPage extends BasePage {
  protected override readonly pagePath = '/checkout';
  public readonly productTitles: Locator;
  public readonly cartTotal: Locator;
  public readonly proceedStep1Button: Locator;
  public readonly proceedStep2Button: Locator;
  public readonly proceedStep3Button: Locator;
  public readonly countrySelect: Locator;
  public readonly postalCodeInput: Locator;
  public readonly houseNumberInput: Locator;
  public readonly streetInput: Locator;
  public readonly cityInput: Locator;
  public readonly stateInput: Locator;
  public readonly paymentMethodSelect: Locator;
  public readonly finishButton: Locator;
  public readonly paymentSuccessMessage: Locator;
  public readonly orderConfirmationBanner: Locator;

  constructor(page: Page) {
    super(page);
    this.productTitles = page.getByTestId('product-title');
    this.cartTotal = page.getByTestId('cart-total');
    this.proceedStep1Button = page.getByTestId('proceed-1');
    this.proceedStep2Button = page.getByTestId('proceed-2');
    this.proceedStep3Button = page.getByTestId('proceed-3');
    this.countrySelect = page.getByTestId('country');
    this.postalCodeInput = page.getByTestId('postal_code');
    this.houseNumberInput = page.getByTestId('house_number');
    this.streetInput = page.getByTestId('street');
    this.cityInput = page.getByTestId('city');
    this.stateInput = page.getByTestId('state');
    this.paymentMethodSelect = page.getByTestId('payment-method');
    this.finishButton = page.getByTestId('finish');
    this.paymentSuccessMessage = page.getByTestId('payment-success-message');
    this.orderConfirmationBanner = page.locator('#order-confirmation');
  }

  public async advanceToBillingAddress(): Promise<void> {
    await test.step('Checkout: advance through Cart and Sign-In steps to Billing Address', async () => {
      await this.proceedStep1Button.click();
      await expect(this.proceedStep2Button).toBeVisible();
      await this.proceedStep2Button.click();
      await expect(this.countrySelect).toBeVisible();
    });
  }

  public async completeBillingAddressWithLookup(
    countryCode: string,
    postalCode: string,
    houseNumber: string,
  ): Promise<void> {
    await test.step(`Checkout: resolve billing address via postcode lookup (${countryCode} ${postalCode})`, async () => {
      await this.countrySelect.selectOption(countryCode);
      await this.postalCodeInput.fill(postalCode);

      const [lookupResponse] = await Promise.all([
        this.page.waitForResponse((res) => res.url().includes('/postcode-lookup') && res.ok()),
        (async () => {
          await this.houseNumberInput.fill(houseNumber);
          await this.houseNumberInput.blur();
        })(),
      ]);

      const resolvedAddress = postcodeLookupSchema.parse(await lookupResponse.json());
      await expect(this.streetInput).toHaveValue(resolvedAddress.street);
      await expect(this.cityInput).toHaveValue(resolvedAddress.city);
      await expect(this.stateInput).toHaveValue(resolvedAddress.state);

      await expect(this.proceedStep3Button).toBeEnabled();
      await this.proceedStep3Button.click();
      await expect(this.paymentMethodSelect).toBeVisible();
    });
  }

  public async confirmCashOnDeliveryAndExtractInvoiceNumber(): Promise<string> {
    return test.step('Checkout: confirm Cash on Delivery payment and submit order', async () => {
      await this.paymentMethodSelect.selectOption('cash-on-delivery');
      await Promise.all([
        this.page.waitForResponse(
          (res) =>
            res.url().includes('/payment/check') && res.request().method() === 'POST' && res.ok(),
        ),
        this.finishButton.click(),
      ]);
      await expect(this.paymentSuccessMessage).toHaveText(/Payment was successful/i);

      await Promise.all([
        this.page.waitForResponse(
          (res) => res.url().endsWith('/invoices') && res.request().method() === 'POST' && res.ok(),
        ),
        this.finishButton.click(),
      ]);
      await expect(this.orderConfirmationBanner).toBeVisible();
      await expect(this.header.cartQuantityBadge).toHaveCount(0);

      const confirmationText = (await this.orderConfirmationBanner.textContent()) ?? '';
      const match = /INV-\d+/.exec(confirmationText);
      if (!match) {
        throw new Error(
          `Expected invoice number (INV-...) in confirmation banner, got: "${confirmationText}"`,
        );
      }
      return match[0];
    });
  }
}
