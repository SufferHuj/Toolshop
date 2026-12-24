import { type APIResponse } from '@playwright/test';
import { BaseApiClient } from './BaseApiClient';
import { postcodeLookupSchema, type PostcodeLookup } from '@api/schemas/common.schema';
import {
  createdInvoiceResponseSchema,
  invoiceDetailResponseSchema,
  paginatedInvoicesSchema,
  paymentCheckResponseSchema,
  type CreatedInvoiceResponse,
  type CreateInvoiceRequest,
  type InvoiceDetailResponse,
  type PaginatedInvoices,
  type PaymentCheckRequest,
  type PaymentCheckResponse,
} from '@api/schemas/invoice.schema';

export class InvoicesApiClient extends BaseApiClient {
  public withToken(accessToken: string): InvoicesApiClient {
    return new InvoicesApiClient(this.request, accessToken, this.baseUrl);
  }

  public async lookupPostcode(postcode: string, country: string): Promise<PostcodeLookup> {
    return this.executeAndParse(
      'GET /postcode-lookup',
      () => this.getRaw('/postcode-lookup', { params: { postcode, country } }),
      200,
      postcodeLookupSchema,
    );
  }

  public async checkPaymentRaw(payload: unknown): Promise<APIResponse> {
    return this.postRaw('/payment/check', { data: payload });
  }

  public async checkPayment(payload: PaymentCheckRequest): Promise<PaymentCheckResponse> {
    return this.executeAndParse(
      'POST /payment/check',
      () => this.checkPaymentRaw(payload),
      200,
      paymentCheckResponseSchema,
    );
  }

  public async createInvoiceRaw(payload: unknown): Promise<APIResponse> {
    return this.postRaw('/invoices', { data: payload });
  }

  public async createInvoice(payload: CreateInvoiceRequest): Promise<CreatedInvoiceResponse> {
    return this.executeAndParse(
      'POST /invoices',
      () => this.createInvoiceRaw(payload),
      201,
      createdInvoiceResponseSchema,
    );
  }

  public async getInvoiceByIdRaw(invoiceId: string): Promise<APIResponse> {
    return this.getRaw(`/invoices/${invoiceId}`);
  }

  public async getInvoiceById(invoiceId: string): Promise<InvoiceDetailResponse> {
    return this.executeAndParse(
      `GET /invoices/${invoiceId}`,
      () => this.getInvoiceByIdRaw(invoiceId),
      200,
      invoiceDetailResponseSchema,
    );
  }

  public async listInvoicesRaw(page?: number): Promise<APIResponse> {
    return this.getRaw('/invoices', { params: { page } });
  }

  public async listInvoices(page?: number): Promise<PaginatedInvoices> {
    return this.executeAndParse(
      'GET /invoices',
      () => this.listInvoicesRaw(page),
      200,
      paginatedInvoicesSchema,
    );
  }
}
