import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test';
import { type z } from 'zod';
import { env } from '@config/env';

export interface RequestOptions {
  params?: Record<string, string | number | boolean | undefined>;
  data?: unknown;
  headers?: Record<string, string>;
}

export abstract class BaseApiClient {
  protected readonly request: APIRequestContext;
  protected readonly baseUrl: string;
  protected readonly accessToken?: string;

  constructor(request: APIRequestContext, accessToken?: string, baseUrl: string = env.API_URL) {
    this.request = request;
    this.accessToken = accessToken;
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  protected buildUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.baseUrl}${normalizedPath}`;
  }

  protected buildHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...extra,
    };

    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    return headers;
  }

  protected cleanParams(
    params?: Record<string, string | number | boolean | undefined>,
  ): Record<string, string | number | boolean> | undefined {
    if (!params) return undefined;
    const entries = Object.entries(params).filter(
      (entry): entry is [string, string | number | boolean] => entry[1] !== undefined,
    );
    return entries.length > 0 ? Object.fromEntries(entries) : undefined;
  }

  public async getRaw(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.request.get(this.buildUrl(path), {
      headers: this.buildHeaders(options.headers),
      params: this.cleanParams(options.params),
    });
  }

  public async postRaw(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.request.post(this.buildUrl(path), {
      headers: this.buildHeaders(options.headers),
      params: this.cleanParams(options.params),
      data: options.data,
    });
  }

  public async putRaw(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.request.put(this.buildUrl(path), {
      headers: this.buildHeaders(options.headers),
      params: this.cleanParams(options.params),
      data: options.data,
    });
  }

  public async deleteRaw(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.request.delete(this.buildUrl(path), {
      headers: this.buildHeaders(options.headers),
      params: this.cleanParams(options.params),
    });
  }

  private async assertStatusCode(
    response: APIResponse,
    expectedStatus: number | number[],
  ): Promise<void> {
    const allowed = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus];
    const actual = response.status();
    if (!allowed.includes(actual)) {
      const bodyText = await response.text();
      expect(
        allowed,
        `Expected HTTP ${allowed.join('/')} for ${response.url()}, got ${actual}. Body: ${bodyText}`,
      ).toContain(actual);
    }
  }

  protected async executeAndExpectStatus(
    stepTitle: string,
    action: () => Promise<APIResponse>,
    expectedStatus: number | number[],
  ): Promise<APIResponse> {
    return test.step(stepTitle, async () => {
      const response = await action();
      await this.assertStatusCode(response, expectedStatus);
      return response;
    });
  }

  protected async executeAndParse<TSchema extends z.ZodTypeAny>(
    stepTitle: string,
    action: () => Promise<APIResponse>,
    expectedStatus: number | number[],
    schema: TSchema,
  ): Promise<z.infer<TSchema>> {
    return test.step(stepTitle, async () => {
      const response = await action();
      await this.assertStatusCode(response, expectedStatus);

      const rawJson: unknown = await response.json();
      const parsed = schema.safeParse(rawJson);

      if (!parsed.success) {
        throw new Error(
          `Zod contract validation failed in "${stepTitle}" (${response.url()}):\n` +
            `${JSON.stringify(parsed.error.issues, null, 2)}\n` +
            `Raw payload: ${JSON.stringify(rawJson)}`,
        );
      }

      return parsed.data as z.infer<TSchema>;
    });
  }
}
