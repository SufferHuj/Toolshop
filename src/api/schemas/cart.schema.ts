import { z } from 'zod';
import { productSummarySchema } from './product.schema';

export const createCartResponseSchema = z.object({
  id: z.string().min(10),
});

export const cartMutationResponseSchema = z.object({
  result: z.string().min(1),
});

export const addCartItemRequestSchema = z.object({
  product_id: z.string().min(10),
  quantity: z.number().int().positive(),
});

export const cartItemSchema = z.object({
  id: z.string().min(10),
  quantity: z.number().int().positive(),
  discount_percentage: z.number().nullable(),
  cart_id: z.string().min(10),
  product_id: z.string().min(10),
  product: productSummarySchema,
});

export const cartResponseSchema = z.object({
  id: z.string().min(10),
  additional_discount_percentage: z.number().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  cart_items: z.array(cartItemSchema),
});

export type AddCartItemRequest = z.infer<typeof addCartItemRequestSchema>;
export type CreateCartResponse = z.infer<typeof createCartResponseSchema>;
export type CartMutationResponse = z.infer<typeof cartMutationResponseSchema>;
export type CartItem = z.infer<typeof cartItemSchema>;
export type CartResponse = z.infer<typeof cartResponseSchema>;
