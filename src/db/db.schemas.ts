import { z } from 'zod';

const decimalNumberSchema = z.union([z.number(), z.string().trim().min(1).pipe(z.coerce.number())]);
const nonNegativeDecimalSchema = decimalNumberSchema.pipe(z.number().nonnegative());
const nullableDecimalSchema = z.union([z.null(), decimalNumberSchema]);
const nullableNonNegativeDecimalSchema = z.union([z.null(), nonNegativeDecimalSchema]);
const nullableIntSchema = z.union([z.null(), z.number().int()]);

export const dbUserRowSchema = z.object({
  id: z.string().min(10),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(20),
  role: z.string().min(1),
  enabled: z.number().int(),
  failed_login_attempts: nullableIntSchema,
  street: z.string().nullable(),
  house_number: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  country: z.string().nullable(),
  postal_code: z.string().nullable(),
});

export const dbInvoiceRowSchema = z.object({
  id: z.string().min(10),
  user_id: z.string().min(10).nullable(),
  invoice_number: z.string().regex(/^INV-\d+$/),
  billing_street: z.string().min(1),
  billing_city: z.string().min(1),
  billing_state: z.string().min(1),
  billing_country: z.string().min(2),
  billing_postal_code: z.string().min(1),
  subtotal: nonNegativeDecimalSchema,
  total: nonNegativeDecimalSchema,
  eco_discount_amount: nonNegativeDecimalSchema,
  additional_discount_amount: nullableNonNegativeDecimalSchema,
  status: z.enum(['AWAITING_FULFILLMENT', 'ON_HOLD', 'AWAITING_SHIPMENT', 'SHIPPED', 'COMPLETED']),
});

export const dbInvoiceItemRowSchema = z.object({
  id: z.string().min(10),
  invoice_id: z.string().min(10),
  product_id: z.string().min(10),
  unit_price: nonNegativeDecimalSchema,
  quantity: decimalNumberSchema.pipe(z.number().int().positive()),
  discount_percentage: nullableDecimalSchema,
  discounted_price: nullableDecimalSchema,
});

export const dbPaymentRowSchema = z.object({
  id: z.string().min(10),
  invoice_id: z.string().min(10),
  payment_method: z.string().min(1),
  payment_details_type: z.string().nullable(),
});

export type DbUserRow = z.infer<typeof dbUserRowSchema>;
export type DbInvoiceRow = z.infer<typeof dbInvoiceRowSchema>;
export type DbInvoiceItemRow = z.infer<typeof dbInvoiceItemRowSchema>;
export type DbPaymentRow = z.infer<typeof dbPaymentRowSchema>;
