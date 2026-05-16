import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, EInvoice } from '../types';

/**
 * EInvoiceModule: /e_invoices endpoints.
 * https://apidocs.parasut.com/#tag/EInvoices
 */
export class EInvoiceModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Create an e-Fatura. Asynchronous: returns a `trackable_jobs` id you must
   * poll via `client.trackableJobs.get(id)` until status is `done`.
   * POST /v4/{company_id}/e_invoices
   */
  public async create(data: unknown): Promise<ApiResponse<unknown>> {
    return this.authorizedRequest<ApiResponse<unknown>>({
      method: 'post',
      url: `/v4/${this.companyId}/e_invoices`,
      data,
    });
  }

  /**
   * Show an e-Fatura.
   * GET /v4/{company_id}/e_invoices/{id}
   */
  public async show(id: string, params: Record<string, unknown> = {}): Promise<ApiResponse<EInvoice>> {
    return this.authorizedRequest<ApiResponse<EInvoice>>({
      method: 'get',
      url: `/v4/${this.companyId}/e_invoices/${id}`,
      params,
    });
  }

  /**
   * Show e-Fatura PDF as raw bytes. Returns 204 (no content) until the PDF is
   * generated — poll until you receive an `ArrayBuffer`.
   * GET /v4/{company_id}/e_invoices/{id}/pdf
   */
  public async showPdf(id: string, params: Record<string, unknown> = {}): Promise<ArrayBuffer | undefined> {
    return this.authorizedRequest<ArrayBuffer | undefined>({
      method: 'get',
      url: `/v4/${this.companyId}/e_invoices/${id}/pdf`,
      params,
      responseType: 'arraybuffer',
    });
  }
}
