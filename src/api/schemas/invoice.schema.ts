import { z } from 'zod';
import { createPaginatedSchema } from './common.schema';
import { productSummarySchema } from './product.schema';

export const paymentMethodSchema = z.enum([
  'bank-transfer',
  'cash-on-delivery',
  'credit-card',
  'buy-now-pay-later',
  'gift-card',
]);

export const paymentCheckRequestSchema = z.object({
  payment_method: paymentMethodSchema,
  payment_details: z.record(z.string(), z.unknown()),
});

export const paymentCheckResponseSchema = z.object({
  message: z.string().min(1),
});

export const createInvoiceRequestSchema = z.object({
  billing_street: z.string().min(1),
  billing_city: z.string().min(1),
  billing_state: z.string().min(1),
  billing_country: z.string().min(2),
  billing_postal_code: z.string().min(1),
  payment_method: paymentMethodSchema,
  payment_details: z.record(z.string(), z.unknown()),
  cart_id: z.string().min(10),
});

export const createdInvoiceResponseSchema = z.object({
  id: z.string().min(10),
  user_id: z.string().min(10),
  invoice_number: z.string().regex(/^INV-\d+$/),
  invoice_date: z.string().min(1),
  billing_street: z.string().min(1),
  billing_city: z.string().min(1),
  billing_state: z.string().min(1),
  billing_country: z.string().min(2),
  billing_postal_code: z.string().min(1),
  subtotal: z.number().nonnegative(),
  total: z.number().nonnegative(),
  additional_discount_percentage: z.number().nullable().optional(),
  additional_discount_amount: z.number().nonnegative().nullable().optional(),
  eco_discount_percentage: z.number().nonnegative().nullable().optional(),
  eco_discount_amount: z.number().nonnegative().nullable().optional(),
  created_at: z.string().min(1),
});

export const invoiceLineProductSchema = productSummarySchema.extend({
  description: z.string().optional(),
  is_rental: z.boolean().optional(),
});

export const invoiceLineSchema = z.object({
  id: z.string().min(10),
  invoice_id: z.string().min(10),
  product_id: z.string().min(10),
  unit_price: z.number().nonnegative(),
  quantity: z.number().int().positive(),
  discount_percentage: z.number().nullable(),
  discounted_price: z.number().nullable(),
  product: invoiceLineProductSchema,
});

export const invoiceDetailResponseSchema = createdInvoiceResponseSchema.extend({
  status: z.string().min(1),
  status_message: z.string().nullable(),
  invoicelines: z.array(invoiceLineSchema),
});

export const invoiceListItemSchema = createdInvoiceResponseSchema.extend({
  user_id: z.string().min(10).nullable(),
  created_at: z.string().min(1).optional(),
  status: z.string().min(1).optional(),
  status_message: z.string().nullable().optional(),
  invoicelines: z.array(invoiceLineSchema).optional(),
});

export const paginatedInvoicesSchema = createPaginatedSchema(invoiceListItemSchema);

export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type PaymentCheckRequest = z.infer<typeof paymentCheckRequestSchema>;
export type PaymentCheckResponse = z.infer<typeof paymentCheckResponseSchema>;
export type CreateInvoiceRequest = z.infer<typeof createInvoiceRequestSchema>;
export type CreatedInvoiceResponse = z.infer<typeof createdInvoiceResponseSchema>;
export type InvoiceDetailResponse = z.infer<typeof invoiceDetailResponseSchema>;
export type PaginatedInvoices = z.infer<typeof paginatedInvoicesSchema>;
