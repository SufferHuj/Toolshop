import { expect, test } from '@fixtures/index';
import {
  buildInvoicePayloadFromLookup,
  buildRegisterUserPayload,
} from '@data/factories/user.factory';

test.describe('Cart & Checkout Invoice API', { tag: ['@api', '@checkout'] }, () => {
  test('manages full cart lifecycle: create, add, update quantity, remove, and delete', async ({
    productsApi,
    cartApi,
  }) => {
    const product = await productsApi.findFirstInStockProduct();
    const createdCart = await cartApi.createCart();

    await cartApi.addItem(createdCart.id, { product_id: product.id, quantity: 2 });
    const afterAdd = await cartApi.getCart(createdCart.id);
    expect(afterAdd.cart_items).toHaveLength(1);
    expect(afterAdd.cart_items[0]?.product_id).toBe(product.id);
    expect(afterAdd.cart_items[0]?.quantity).toBe(2);

    await cartApi.updateItemQuantity(createdCart.id, product.id, 4);
    const afterUpdate = await cartApi.getCart(createdCart.id);
    expect(afterUpdate.cart_items[0]?.quantity).toBe(4);

    await cartApi.removeItem(createdCart.id, product.id);
    const afterRemove = await cartApi.getCart(createdCart.id);
    expect(afterRemove.cart_items).toHaveLength(0);

    await cartApi.deleteCart(createdCart.id);
    const deletedResponse = await cartApi.getCartRaw(createdCart.id);
    expect(deletedResponse.status()).toBe(404);
  });

  test(
    'completes checkout, validates exact invoice math, and lists customer invoices',
    { tag: ['@smoke'] },
    async ({ productsApi, cartApi, registeredCustomer }) => {
      const product = await productsApi.findFirstInStockProduct();
      const quantity = 2;

      const cart = await cartApi.createCart();
      await cartApi.addItem(cart.id, { product_id: product.id, quantity });

      const paymentCheck = await registeredCustomer.invoicesApi.checkPayment({
        payment_method: 'cash-on-delivery',
        payment_details: {},
      });
      expect(paymentCheck.message).toMatch(/payment was successful/i);

      const addressLookup = await registeredCustomer.invoicesApi.lookupPostcode('1010', 'AT');
      const invoicePayload = buildInvoicePayloadFromLookup(cart.id, addressLookup);

      const createdInvoice = await registeredCustomer.invoicesApi.createInvoice(invoicePayload);
      expect(createdInvoice.user_id).toBe(registeredCustomer.user.id);
      expect(createdInvoice.subtotal).toBeCloseTo(product.price * quantity, 2);

      const expectedTotal =
        createdInvoice.subtotal -
        (createdInvoice.additional_discount_amount ?? 0) -
        (createdInvoice.eco_discount_amount ?? 0);
      expect(createdInvoice.total).toBeCloseTo(expectedTotal, 2);

      const invoiceDetails = await registeredCustomer.invoicesApi.getInvoiceById(createdInvoice.id);
      expect(invoiceDetails.invoice_number).toBe(createdInvoice.invoice_number);
      expect(invoiceDetails.status).toBe('AWAITING_FULFILLMENT');
      expect(invoiceDetails.invoicelines).toHaveLength(1);
      expect(invoiceDetails.invoicelines[0]?.product_id).toBe(product.id);
      expect(invoiceDetails.invoicelines[0]?.quantity).toBe(quantity);

      const customerInvoices = await registeredCustomer.invoicesApi.listInvoices(1);
      expect(customerInvoices.data.some((inv) => inv.id === createdInvoice.id)).toBe(true);
    },
  );

  test(
    'prevents cross-user BOLA/IDOR access to another customer invoice',
    { tag: ['@rbac'] },
    async ({ productsApi, cartApi, authApi, invoicesApi, registeredCustomer }) => {
      const product = await productsApi.findFirstInStockProduct();
      const cart = await cartApi.createCart();
      await cartApi.addItem(cart.id, { product_id: product.id, quantity: 1 });

      const addressLookup = await registeredCustomer.invoicesApi.lookupPostcode('1010', 'AT');
      const customerAInvoice = await registeredCustomer.invoicesApi.createInvoice(
        buildInvoicePayloadFromLookup(cart.id, addressLookup),
      );

      const customerBPayload = buildRegisterUserPayload();
      await authApi.register(customerBPayload);
      const customerBLogin = await authApi.login({
        email: customerBPayload.email,
        password: customerBPayload.password,
      });
      const customerBInvoicesApi = invoicesApi.withToken(customerBLogin.access_token);

      const bolaAttempt = await customerBInvoicesApi.getInvoiceByIdRaw(customerAInvoice.id);
      expect([403, 404]).toContain(bolaAttempt.status());
    },
  );

  test('rejects unauthenticated invoice creation (401) and country/city mismatch (422)', async ({
    productsApi,
    cartApi,
    invoicesApi,
    registeredCustomer,
  }) => {
    const product = await productsApi.findFirstInStockProduct();
    const cart = await cartApi.createCart();
    await cartApi.addItem(cart.id, { product_id: product.id, quantity: 1 });

    const addressLookup = await invoicesApi.lookupPostcode('1010', 'AT');
    const validPayload = buildInvoicePayloadFromLookup(cart.id, addressLookup);

    const unauthAttempt = await invoicesApi.createInvoiceRaw(validPayload);
    expect(unauthAttempt.status()).toBe(401);

    const mismatchedCountryPayload = buildInvoicePayloadFromLookup(cart.id, addressLookup, {
      billing_country: 'US',
    });
    const mismatchAttempt =
      await registeredCustomer.invoicesApi.createInvoiceRaw(mismatchedCountryPayload);
    expect(mismatchAttempt.status()).toBe(422);

    const errorBody = (await mismatchAttempt.json()) as { billing_country?: string[] };
    expect(errorBody.billing_country?.[0]).toMatch(/does not match|does not belong/i);
  });
});
