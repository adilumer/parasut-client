import { ApiResponse, ApiListResponse, SalesInvoice } from '../types';
import { BaseModule, BaseModuleOptions } from './base-module';

/**
 * SalesInvoiceModule: /sales_invoices endpoints.
 * https://apidocs.parasut.com/#tag/SalesInvoices
 */
export class SalesInvoiceModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all sales invoices for a company.
   * GET /v4/{company_id}/sales_invoices
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<SalesInvoice>> {
    return this.authorizedRequest<ApiListResponse<SalesInvoice>>({
      method: 'get',
      url: `/v4/${this.companyId}/sales_invoices`,
      params,
    });
  }

  /**
   * Get a sales invoice by ID.
   * GET /v4/{company_id}/sales_invoices/{invoice_id}
   */
  public async get(invoiceId: string, params: Record<string, any> = {}): Promise<ApiResponse<SalesInvoice>> {
    return this.authorizedRequest<ApiResponse<SalesInvoice>>({
      method: 'get',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}`,
      params,
    });
  }

  /**
   * Create a new sales invoice.
   * POST /v4/{company_id}/sales_invoices
   */
  public async create(data: any): Promise<ApiResponse<SalesInvoice>> {
    return this.authorizedRequest<ApiResponse<SalesInvoice>>({
      method: 'post',
      url: `/v4/${this.companyId}/sales_invoices`,
      data,
    });
  }

  /**
   * Update a sales invoice.
   * PUT /v4/{company_id}/sales_invoices/{invoice_id}
   */
  public async update(invoiceId: string, data: any): Promise<ApiResponse<SalesInvoice>> {
    return this.authorizedRequest<ApiResponse<SalesInvoice>>({
      method: 'put',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}`,
      data,
    });
  }

  /**
   * Delete a sales invoice.
   * DELETE /v4/{company_id}/sales_invoices/{invoice_id}
   */
  public async delete(invoiceId: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}`,
    });
  }

  /**
   * Cancel a sales invoice.
   * DELETE /v4/{company_id}/sales_invoices/{invoice_id}/cancel
   */
  public async cancel(invoiceId: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}/cancel`,
    });
  }

  /**
   * Archive a sales invoice.
   * PATCH /v4/{company_id}/sales_invoices/{invoice_id}/archive
   */
  public async archive(invoiceId: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}/archive`,
      data: {},
    });
  }

  /**
   * Unarchive a sales invoice.
   * PATCH /v4/{company_id}/sales_invoices/{invoice_id}/unarchive
   */
  public async unarchive(invoiceId: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}/unarchive`,
      data: {},
    });
  }

  /**
   * Create payment for a sales invoice.
   * POST /v4/{company_id}/sales_invoices/{invoice_id}/payments
   */
  public async createPayment(invoiceId: string, data: any): Promise<ApiResponse<any>> {
    return this.authorizedRequest<ApiResponse<any>>({
      method: 'post',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}/payments`,
      data,
    });
  }

  /**
   * Recover a cancelled sales invoice.
   * PATCH /v4/{company_id}/sales_invoices/{invoice_id}/recover
   */
  public async recover(invoiceId: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}/recover`,
      data: {},
    });
  }

  /**
   * Convert sales invoice to invoice.
   * PATCH /v4/{company_id}/sales_invoices/{invoice_id}/convert_to_invoice
   */
  public async convertToInvoice(invoiceId: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/sales_invoices/${invoiceId}/convert_to_invoice`,
      data: {},
    });
  }
}