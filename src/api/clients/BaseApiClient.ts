import { test, type APIRequestContext, type APIResponse } from '@playwright/test';
import { type z } from 'zod';
import { env } from '@config/env';
import { assertStatusCode, parseResponse } from '../response';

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

  private async send(
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    options: RequestOptions,
  ): Promise<APIResponse> {
    const url = this.buildUrl(path);
    const headers = this.buildHeaders(options.headers);
    const params = this.cleanParams(options.params);
    const data = method === 'post' || method === 'put' ? options.data : undefined;

    try {
      return await this.request[method](url, { headers, params, data });
    } catch (error) {
      // Playwright's call log can include the URL, credentials and request headers.
      const reason =
        error instanceof Error && error.name === 'TimeoutError' ? 'timed out' : 'failed';
      throw new Error(`${method.toUpperCase()} request ${reason}. Request details: [REDACTED]`);
    }
  }

  public async getRaw(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('get', path, options);
  }

  public async postRaw(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('post', path, options);
  }

  public async putRaw(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('put', path, options);
  }

  public async deleteRaw(path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.send('delete', path, options);
  }

  protected async executeAndExpectStatus(
    stepTitle: string,
    action: () => Promise<APIResponse>,
    expectedStatus: number | number[],
  ): Promise<APIResponse> {
    return test.step(stepTitle, async () => {
      const response = await action();
      assertStatusCode(stepTitle, response.status(), expectedStatus);
      return response;
    });
  }

  protected async executeAndParse<TSchema extends z.ZodType>(
    stepTitle: string,
    action: () => Promise<APIResponse>,
    expectedStatus: number | number[],
    schema: TSchema,
  ): Promise<z.infer<TSchema>> {
    return test.step(stepTitle, async () => {
      const response = await action();
      return parseResponse(stepTitle, response, expectedStatus, schema);
    });
  }
}
