import { expect, test } from '@fixtures/index';
import {
  buildInvoicePayloadFromLookup,
  buildRegisterUserPayload,
} from '@data/factories/user.factory';
import { requireFirst } from '@data/helpers';

test.describe(
  'API <-> MariaDB Persistence & Relational Integrity',
  { tag: ['@api', '@db'] },
  () => {
    test('persists registered customer with bcrypt password hash and flat address columns', async ({
      authApi,
      db,
    }) => {
      const payload = buildRegisterUserPayload({
        address: {
          street: 'Mariahilfer Strasse',
          house_number: '42',
          city: 'Vienna',
          state: 'Vienna',
          country: 'AT',
          postal_code: '1060',
        },
      });

      const createdUser = await authApi.register(payload);
      const dbUser = await db.getUserById(createdUser.id);

      expect(dbUser.email).toBe(payload.email);
      expect(dbUser.first_name).toBe(payload.first_name);
      expect(dbUser.last_name).toBe(payload.last_name);
      expect(dbUser.role).toBe('user');
      expect(dbUser.enabled).toBe(1);

      // Security check: plaintext password is never stored; must be a valid bcrypt hash
      expect(dbUser.password).not.toBe(payload.password);
      expect(dbUser.password).toMatch(/^\$2[ayb]\$\d{2}\$.{53}$/);

      // Mapping check: nested API address object maps to flat columns in `users` table
      expect(dbUser.street).toBe('Mariahilfer Strasse');
      expect(dbUser.house_number).toBe('42');
      expect(dbUser.city).toBe('Vienna');
      expect(dbUser.country).toBe('AT');
      expect(dbUser.postal_code).toBe('1060');
    });

    test('does not leave orphan user rows in MariaDB when registration fails with 422', async ({
      authApi,
      db,
    }) => {
      const invalidPayload = buildRegisterUserPayload({
        password: 'weakpassword',
      });

      const response = await authApi.registerRaw(invalidPayload);
      expect(response.status()).toBe(422);

      const orphanUser = await db.findUserByEmail(invalidPayload.email);
      expect(orphanUser).toBeNull();
    });

    test('maintains relational integrity across invoices, invoice_items, and payments for multi-item order', async ({
      productsApi,
      cartApi,
      registeredCustomer,
      db,
    }) => {
      const catalog = await productsApi.listProducts({ is_rental: false });
      const purchasable = catalog.data.filter((item) => item.in_stock && !item.is_rental);
      const firstProduct = requireFirst(purchasable, 'first purchasable product');
      const secondProduct = requireFirst(purchasable.slice(1), 'second purchasable product');

      const cart = await cartApi.createCart();
      await cartApi.addItem(cart.id, { product_id: firstProduct.id, quantity: 2 });
      await cartApi.addItem(cart.id, { product_id: secondProduct.id, quantity: 3 });

      const addressLookup = await registeredCustomer.invoicesApi.lookupPostcode('1010', 'AT');
      const createdInvoice = await registeredCustomer.invoicesApi.createInvoice(
        buildInvoicePayloadFromLookup(cart.id, addressLookup),
      );

      const dbInvoice = await db.getInvoiceByNumber(createdInvoice.invoice_number);
      expect(dbInvoice.id).toBe(createdInvoice.id);
      expect(dbInvoice.user_id).toBe(registeredCustomer.user.id);
      expect(dbInvoice.status).toBe('AWAITING_FULFILLMENT');
      expect(dbInvoice.billing_city).toBe(addressLookup.city);
      expect(dbInvoice.billing_country).toBe(addressLookup.country);

      const dbItems = await db.findInvoiceItems(dbInvoice.id);
      expect(dbItems).toHaveLength(2);
      expect(dbItems).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            product_id: firstProduct.id,
            quantity: 2,
            unit_price: firstProduct.price,
            discount_percentage: null,
            discounted_price: null,
          }),
          expect.objectContaining({
            product_id: secondProduct.id,
            quantity: 3,
            unit_price: secondProduct.price,
            discount_percentage: null,
            discounted_price: null,
          }),
        ]),
      );

      const itemsSum = dbItems.reduce((acc, row) => acc + row.unit_price * row.quantity, 0);
      const expectedSubtotal = firstProduct.price * 2 + secondProduct.price * 3;
      expect(itemsSum).toBeCloseTo(expectedSubtotal, 2);
      expect(dbInvoice.subtotal).toBeCloseTo(expectedSubtotal, 2);

      const expectedTotal =
        dbInvoice.subtotal -
        (dbInvoice.additional_discount_amount ?? 0) -
        dbInvoice.eco_discount_amount;
      expect(dbInvoice.total).toBeCloseTo(expectedTotal, 2);

      const dbPayment = await db.getPaymentByInvoiceId(dbInvoice.id);
      expect(dbPayment.payment_method).toBe('cash-on-delivery');
    });
  },
);
