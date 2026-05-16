import { ApiResponse, ApiListResponse, Contact } from '../types';
import { BaseModule, BaseModuleOptions } from './base-module';

/**
 * ContactsModule: /contacts endpoints (customers and suppliers).
 * https://apidocs.parasut.com/#tag/Contacts
 */
export class ContactsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all contacts
   * GET /v4/{company_id}/contacts
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<Contact>> {
    return this.authorizedRequest<ApiListResponse<Contact>>({
      method: 'get',
      url: `/v4/${this.companyId}/contacts`,
      params,
    });
  }

  /**
   * Get a specific contact
   * GET /v4/{company_id}/contacts/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<Contact>> {
    return this.authorizedRequest<ApiResponse<Contact>>({
      method: 'get',
      url: `/v4/${this.companyId}/contacts/${id}`,
      params,
    });
  }

  /**
   * Create a new contact
   * POST /v4/{company_id}/contacts
   */
  public async create(data: any): Promise<ApiResponse<Contact>> {
    return this.authorizedRequest<ApiResponse<Contact>>({
      method: 'post',
      url: `/v4/${this.companyId}/contacts`,
      data,
    });
  }

  /**
   * Update a contact
   * PUT /v4/{company_id}/contacts/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<Contact>> {
    return this.authorizedRequest<ApiResponse<Contact>>({
      method: 'put',
      url: `/v4/${this.companyId}/contacts/${id}`,
      data,
    });
  }

  /**
   * Delete a contact
   * DELETE /v4/{company_id}/contacts/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/contacts/${id}`,
    });
  }

  /**
   * Archive a contact
   * PATCH /v4/{company_id}/contacts/{id}/archive
   */
  public async archive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/contacts/${id}/archive`,
    });
  }

  /**
   * Unarchive a contact
   * PATCH /v4/{company_id}/contacts/{id}/unarchive
   */
  public async unarchive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/contacts/${id}/unarchive`,
    });
  }

  /**
   * Create a debit transaction for a contact
   * POST /v4/{company_id}/contacts/{id}/contact_debit_transactions
   */
  public async createDebitTransaction(id: string, data: any): Promise<ApiResponse<any>> {
    return this.authorizedRequest<ApiResponse<any>>({
      method: 'post',
      url: `/v4/${this.companyId}/contacts/${id}/contact_debit_transactions`,
      data,
    });
  }

  /**
   * Create a credit transaction for a contact
   * POST /v4/{company_id}/contacts/{id}/contact_credit_transactions
   */
  public async createCreditTransaction(id: string, data: any): Promise<ApiResponse<any>> {
    return this.authorizedRequest<ApiResponse<any>>({
      method: 'post',
      url: `/v4/${this.companyId}/contacts/${id}/contact_credit_transactions`,
      data,
    });
  }
}
