import { z } from 'zod';
import { createPaginatedSchema } from './common.schema';

export const brandSchema = z.object({
  id: z.string().min(10),
  name: z.string().min(1),
  slug: z.string().min(1).optional(),
});

export const categorySchema = z.object({
  id: z.string().min(10),
  name: z.string().min(1),
  slug: z.string().min(1).optional(),
  parent_id: z.string().nullable().optional(),
});

export const productImageSchema = z.object({
  id: z.string().min(10),
  by_name: z.string().nullable().optional(),
  by_url: z.string().nullable().optional(),
  source_name: z.string().nullable().optional(),
  source_url: z.string().nullable().optional(),
  file_name: z.string().optional(),
  title: z.string().nullable().optional(),
});

export const productSpecSchema = z.object({
  id: z.string().min(10),
  product_id: z.string().min(10),
  spec_name: z.string().min(1),
  spec_value: z.string().min(1),
  spec_unit: z.string().nullable(),
});

export const productSummarySchema = z.object({
  id: z.string().min(10),
  name: z.string().min(1),
  description: z.string(),
  price: z.number().nonnegative(),
  is_location_offer: z.boolean().optional(),
  is_rental: z.boolean(),
  co2_rating: z.enum(['A', 'B', 'C', 'D', 'E']).nullable().optional(),
  in_stock: z.boolean(),
  is_eco_friendly: z.boolean(),
  product_image: productImageSchema.nullable().optional(),
  category: categorySchema.optional(),
  brand: brandSchema.optional(),
});

export const productDetailSchema = productSummarySchema.extend({
  specs: z.array(productSpecSchema).optional(),
});

export const paginatedProductsSchema = createPaginatedSchema(productSummarySchema);
export const categoriesListSchema = z.array(categorySchema);
export const brandsListSchema = z.array(brandSchema);

export interface ProductQueryParams {
  page?: number;
  q?: string;
  by_category?: string;
  by_brand?: string;
  is_rental?: boolean;
  eco_friendly?: boolean;
  sort?: string;
  between?: string;
}

export type Brand = z.infer<typeof brandSchema>;
export type Category = z.infer<typeof categorySchema>;
export type ProductSummary = z.infer<typeof productSummarySchema>;
export type ProductDetail = z.infer<typeof productDetailSchema>;
export type PaginatedProducts = z.infer<typeof paginatedProductsSchema>;
