import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, EInvoiceInbox } from '../types';

/**
 * EInvoiceInboxesModule: /e_invoice_inboxes endpoints. Use this to check
 * whether a contact is an e-Fatura user before deciding between e-Fatura and
 * e-Arşiv.
 * https://apidocs.parasut.com/#tag/EInvoiceInboxes
 */
export class EInvoiceInboxesModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all e-invoice inboxes
   * GET /v4/{company_id}/e_invoice_inboxes
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<EInvoiceInbox>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/e_invoice_inboxes`,
      params,
    });
  }

  /**
   * Get a specific e-invoice inbox
   * GET /v4/{company_id}/e_invoice_inboxes/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<EInvoiceInbox>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/e_invoice_inboxes/${id}`,
      params,
    });
  }
}
