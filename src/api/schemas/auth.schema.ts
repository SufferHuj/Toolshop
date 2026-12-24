import { z } from 'zod';
import { createPaginatedSchema } from './common.schema';

export const userAddressRequestSchema = z.object({
  street: z.string().min(1).max(70),
  house_number: z.string().min(1).max(10),
  city: z.string().min(1).max(40),
  state: z.string().min(1).max(40),
  country: z.string().min(1).max(40),
  postal_code: z.string().min(1).max(10),
});

export const userAddressResponseSchema = z.object({
  street: z.string().nullable(),
  house_number: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  country: z.string().nullable(),
  postal_code: z.string().nullable(),
});

export const registerUserRequestSchema = z.object({
  first_name: z.string().min(1).max(40),
  last_name: z.string().min(1).max(20),
  address: userAddressRequestSchema,
  phone: z.string().min(6).max(24),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  password: z.string().min(8),
  email: z.string().email().max(256),
});

export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const loginResponseSchema = z.object({
  access_token: z.string().min(20),
  token_type: z.string().toLowerCase().pipe(z.literal('bearer')),
  expires_in: z.number().int().positive(),
});

export const userResponseSchema = z.object({
  id: z.string().min(10),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().nullable(),
  dob: z.string().nullable(),
  provider: z.string().nullable().optional(),
  totp_enabled: z.boolean().optional(),
  enabled: z.boolean().optional(),
  failed_login_attempts: z.number().int().nullable().optional(),
  created_at: z.string().min(1),
  address: userAddressResponseSchema,
});

export const paginatedUsersSchema = createPaginatedSchema(userResponseSchema);

export type RegisterUserRequest = z.infer<typeof registerUserRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type UserResponse = z.infer<typeof userResponseSchema>;
export type PaginatedUsers = z.infer<typeof paginatedUsersSchema>;
