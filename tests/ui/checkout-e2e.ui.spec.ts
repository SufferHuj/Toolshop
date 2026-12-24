import { expect, test } from '@fixtures/index';

test.describe(
  'Hybrid Full-Stack Checkout E2E (API -> UI -> MariaDB)',
  { tag: ['@ui', '@checkout', '@db', '@smoke'] },
  () => {
    test('pre-seeds user and cart via API, completes UI checkout, and verifies invoice across UI, API, and MariaDB', async ({
      productsApi,
      cartApi,
      registeredCustomer,
      checkoutPage,
      accountInvoicesPage,
      db,
    }) => {
      const product = await productsApi.findFirstInStockProduct();
      const quantity = 2;
      const expectedSubtotal = (product.price * quantity).toFixed(2);

      const cart = await cartApi.createCart();
      await cartApi.addItem(cart.id, { product_id: product.id, quantity });

      await checkoutPage.injectSession({
        token: registeredCustomer.token,
        cartId: cart.id,
        cartQuantity: quantity,
      });

      await checkoutPage.open();
      await expect(checkoutPage.productTitles.first()).toHaveText(product.name);
      await expect(checkoutPage.cartTotal).toContainText(`$${expectedSubtotal}`);

      await checkoutPage.advanceToBillingAddress();
      await checkoutPage.completeBillingAddressWithLookup('AT', '1010', '10');

      const invoiceNumber = await checkoutPage.confirmCashOnDeliveryAndExtractInvoiceNumber();
      expect(invoiceNumber).toMatch(/^INV-\d+$/);

      // 1. UI verification (/account/invoices + cleared cart badge)
      await accountInvoicesPage.open();
      await expect(accountInvoicesPage.pageTitle).toHaveText('Invoices');
      await expect(accountInvoicesPage.header.cartQuantityBadge).toHaveCount(0);
      const row = accountInvoicesPage.invoiceRow(invoiceNumber);
      await expect(row).toBeVisible();
      await expect(row).toContainText(`$${expectedSubtotal}`);

      // 2. REST API verification
      const apiInvoices = await registeredCustomer.invoicesApi.listInvoices(1);
      const matchingApiInvoice = apiInvoices.data.find(
        (inv) => inv.invoice_number === invoiceNumber,
      );
      expect(matchingApiInvoice).toBeDefined();
      expect(matchingApiInvoice?.subtotal).toBeCloseTo(product.price * quantity, 2);

      // 3. Direct MariaDB relational verification (invoices + invoice_items + payments)
      const dbInvoice = await db.getInvoiceByNumber(invoiceNumber);
      expect(dbInvoice.user_id).toBe(registeredCustomer.user.id);
      expect(dbInvoice.status).toBe('AWAITING_FULFILLMENT');
      expect(dbInvoice.subtotal).toBeCloseTo(product.price * quantity, 2);

      const dbItems = await db.findInvoiceItems(dbInvoice.id);
      expect(dbItems).toHaveLength(1);
      expect(dbItems[0]?.product_id).toBe(product.id);
      expect(dbItems[0]?.quantity).toBe(quantity);
      expect(dbItems[0]?.unit_price).toBeCloseTo(product.price, 2);

      const dbPayment = await db.getPaymentByInvoiceId(dbInvoice.id);
      expect(dbPayment.payment_method).toBe('cash-on-delivery');
    });
  },
);
