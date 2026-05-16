import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, BankFee } from '../types';

/**
 * BankFeesModule: /bank_fees endpoints.
 * https://apidocs.parasut.com/#tag/BankFees
 */
export class BankFeesModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Get a specific bank fee
   * GET /v4/{company_id}/bank_fees/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<BankFee>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/bank_fees/${id}`,
      params,
    });
  }

  /**
   * Create a new bank fee
   * POST /v4/{company_id}/bank_fees
   */
  public async create(data: any): Promise<ApiResponse<BankFee>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/bank_fees`,
      data,
    });
  }

  /**
   * Update a bank fee
   * PUT /v4/{company_id}/bank_fees/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<BankFee>> {
    return this.authorizedRequest({
      method: 'put',
      url: `/v4/${this.companyId}/bank_fees/${id}`,
      data,
    });
  }

  /**
   * Delete a bank fee
   * DELETE /v4/{company_id}/bank_fees/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/bank_fees/${id}`,
    });
  }

  /**
   * Archive a bank fee
   * PATCH /v4/{company_id}/bank_fees/{id}/archive
   */
  public async archive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/bank_fees/${id}/archive`,
    });
  }

  /**
   * Unarchive a bank fee
   * PATCH /v4/{company_id}/bank_fees/{id}/unarchive
   */
  public async unarchive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/bank_fees/${id}/unarchive`,
    });
  }

  /**
   * Create payment for a bank fee
   * POST /v4/{company_id}/bank_fees/{id}/payments
   */
  public async createPayment(id: string, data: any): Promise<ApiResponse<any>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/bank_fees/${id}/payments`,
      data,
    });
  }
}
