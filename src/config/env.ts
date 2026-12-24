import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  UI_URL: z.string().url().default('http://localhost:4200'),
  API_URL: z.string().url().default('http://localhost:8091'),
  MAILPIT_URL: z.string().url().default('http://localhost:8025'),

  DB_HOST: z.string().min(1).default('127.0.0.1'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1).default('root'),
  DB_PASSWORD: z.string().default('root'),
  DB_NAME: z.string().min(1).default('toolshop'),

  ADMIN_EMAIL: z.string().email().default('admin@practicesoftwaretesting.com'),
  ADMIN_PASSWORD: z.string().min(1).default('welcome01'),
  CUSTOMER_EMAIL: z.string().email().default('customer@practicesoftwaretesting.com'),
  CUSTOMER_PASSWORD: z.string().min(1).default('welcome01'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Failed to validate environment variables via Zod.');
}

export type EnvConfig = z.infer<typeof envSchema>;
export const env: EnvConfig = parsed.data;
