import { type APIResponse } from '@playwright/test';
import { z } from 'zod';

// Record keys can be user data. Only print field names declared by the schema.
function schemaPath(schema: z.ZodType, path: PropertyKey[]): string {
  let current: unknown = schema;
  const parts: (string | number)[] = [];
  for (const part of path) {
    if (current instanceof z.ZodArray && typeof part === 'number') {
      current = current.element;
    } else if (
      current instanceof z.ZodObject &&
      typeof part === 'string' &&
      Object.hasOwn(current.shape, part)
    ) {
      current = current.shape[part];
    } else {
      parts.push('[REDACTED]');
      break;
    }
    parts.push(part);
  }
  return parts.join('.') || '<root>';
}

// Only include the static operation name, HTTP status and schema diagnostics in reports.
export function assertStatusCode(
  operation: string,
  actual: number,
  expected: number | number[],
): void {
  const allowed = Array.isArray(expected) ? expected : [expected];
  if (!allowed.includes(actual)) {
    throw new Error(
      `${operation}: expected HTTP ${allowed.join('/')}, got ${actual}. Body: [REDACTED]`,
    );
  }
}

export async function parseResponse<TSchema extends z.ZodType>(
  operation: string,
  response: Pick<APIResponse<unknown>, 'status' | 'json'>,
  expectedStatus: number | number[],
  schema: TSchema,
): Promise<z.infer<TSchema>> {
  const status = response.status();
  assertStatusCode(operation, status, expectedStatus);
  const context = `${operation} (HTTP ${status})`;
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    // JSON parser errors can quote part of the response.
    throw new Error(`${context}: could not read JSON. Body: [REDACTED]`);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    // Zod messages and nested issue details may contain input values.
    const issues = parsed.error.issues
      .slice(0, 10)
      .map(({ path, code }) => `${schemaPath(schema, path)}: ${code}`)
      .join(', ');
    throw new Error(`${context}: Zod contract validation failed (${issues}). Body: [REDACTED]`);
  }
  return parsed.data;
}
