import { z } from 'zod';

export function createPaginatedSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    current_page: z.number().int().positive(),
    data: z.array(itemSchema),
    from: z.number().int().nullable(),
    last_page: z.number().int().positive(),
    per_page: z.number().int().positive(),
    to: z.number().int().nullable(),
    total: z.number().int().nonnegative(),
  });
}

export const statusResponseSchema = z.object({
  version: z.string().min(1),
  environment: z.string().min(1),
  app_name: z.string().min(1),
});

export const postcodeLookupSchema = z.object({
  street: z.string().min(1),
  house_number: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  country: z.string().length(2),
  postcode: z.string().min(1),
});

export type StatusResponse = z.infer<typeof statusResponseSchema>;
export type PostcodeLookup = z.infer<typeof postcodeLookupSchema>;
