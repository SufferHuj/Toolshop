import { z } from 'zod';
import { expect, test } from '@fixtures/index';
import { AuthApiClient } from '@api/clients/AuthApiClient';
import { parseResponse } from '@api/response';
import { loginResponseSchema } from '@api/schemas/auth.schema';

const secret = 'private-test-value-never-log';

function response(body: string, status = 200) {
  return {
    status: () => status,
    url: () => `https://example.invalid/users/login?token=${secret}`,
    text: () => Promise.resolve(body),
    json: (): Promise<unknown> => Promise.resolve(JSON.parse(body) as unknown),
  };
}

test.describe('API error redaction', { tag: '@api' }, () => {
  test('omits the URL and body on an unexpected status', async () => {
    const result = parseResponse(
      'POST /users/login',
      response(`Bearer ${secret}`, 403),
      [200, 201],
      loginResponseSchema,
    );
    await expect(result).rejects.toThrow(
      /^POST \/users\/login: expected HTTP 200\/201, got 403\. Body: \[REDACTED\]$/,
    );
  });

  test('keeps the schema path and code without echoing values or issue messages', async () => {
    const schema = z.object({
      users: z.array(z.object({ email: z.email({ error: `Invalid email: ${secret}` }) })),
    });
    const body = JSON.stringify({
      users: [{ email: secret, password: secret }],
      access_token: secret,
      payment_details: { card_number: secret, cvv: secret },
    });
    await expect(parseResponse('GET /users', response(body), 200, schema)).rejects.toThrow(
      /^GET \/users \(HTTP 200\): Zod contract validation failed \(users\.0\.email: invalid_format\)\. Body: \[REDACTED\]$/,
    );
  });

  test('hides dynamic record keys in schema paths', async () => {
    const schema = z.object({ users: z.record(z.string(), z.number()) });
    const body = JSON.stringify({ users: { [secret]: 'invalid' } });
    await expect(parseResponse('GET /users', response(body), 200, schema)).rejects.toThrow(
      /^GET \/users \(HTTP 200\): Zod contract validation failed \(users\.\[REDACTED\]: invalid_type\)\. Body: \[REDACTED\]$/,
    );
  });

  test('does not echo the JSON parser input', async () => {
    const result = parseResponse('POST /users/login', response(secret), 200, loginResponseSchema);
    await expect(result).rejects.toThrow(
      /^POST \/users\/login \(HTTP 200\): could not read JSON\. Body: \[REDACTED\]$/,
    );
  });

  test('omits the Playwright call log on transport failure', async ({ request }) => {
    request.post = () => Promise.reject(new Error(`Authorization: Bearer ${secret}`));
    const client = new AuthApiClient(request);
    await expect(client.loginRaw({ password: secret })).rejects.toThrow(
      /^POST request failed\. Request details: \[REDACTED\]$/,
    );
  });

  test('returns the original token on success', async () => {
    const body = { access_token: secret, token_type: 'bearer', expires_in: 300 };
    const result = parseResponse(
      'POST /users/login',
      response(JSON.stringify(body)),
      200,
      loginResponseSchema,
    );
    await expect(result).resolves.toEqual(body);
  });
});
