import { ApiResponse, ApiListResponse, PurchaseBill } from '../types';
import { BaseModule, BaseModuleOptions } from './base-module';

/**
 * PurchaseBillsModule: /purchase_bills endpoints.
 * https://apidocs.parasut.com/#tag/PurchaseBills
 */
export class PurchaseBillsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all purchase bills
   * GET /v4/{company_id}/purchase_bills
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<PurchaseBill>> {
    return this.authorizedRequest<ApiListResponse<PurchaseBill>>({
      method: 'get',
      url: `/v4/${this.companyId}/purchase_bills`,
      params,
    });
  }

  /**
   * Get a specific purchase bill
   * GET /v4/{company_id}/purchase_bills/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<PurchaseBill>> {
    return this.authorizedRequest<ApiResponse<PurchaseBill>>({
      method: 'get',
      url: `/v4/${this.companyId}/purchase_bills/${id}`,
      params,
    });
  }

  /**
   * Create a new purchase bill
   * POST /v4/{company_id}/purchase_bills
   */
  public async create(data: any): Promise<ApiResponse<PurchaseBill>> {
    return this.authorizedRequest<ApiResponse<PurchaseBill>>({
      method: 'post',
      url: `/v4/${this.companyId}/purchase_bills`,
      data,
    });
  }

  /**
   * Update a purchase bill
   * PUT /v4/{company_id}/purchase_bills/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<PurchaseBill>> {
    return this.authorizedRequest<ApiResponse<PurchaseBill>>({
      method: 'put',
      url: `/v4/${this.companyId}/purchase_bills/${id}`,
      data,
    });
  }

  /**
   * Delete a purchase bill
   * DELETE /v4/{company_id}/purchase_bills/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/purchase_bills/${id}`,
    });
  }

  /**
   * Archive a purchase bill
   * PATCH /v4/{company_id}/purchase_bills/{id}/archive
   */
  public async archive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/purchase_bills/${id}/archive`,
    });
  }

  /**
   * Unarchive a purchase bill
   * PATCH /v4/{company_id}/purchase_bills/{id}/unarchive
   */
  public async unarchive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/purchase_bills/${id}/unarchive`,
    });
  }

  /**
   * Create payment for a purchase bill
   * POST /v4/{company_id}/purchase_bills/{id}/payments
   */
  public async createPayment(id: string, data: any): Promise<ApiResponse<any>> {
    return this.authorizedRequest<ApiResponse<any>>({
      method: 'post',
      url: `/v4/${this.companyId}/purchase_bills/${id}/payments`,
      data,
    });
  }

  /**
   * Cancel a purchase bill
   * DELETE /v4/{company_id}/purchase_bills/{id}/cancel
   */
  public async cancel(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/purchase_bills/${id}/cancel`,
    });
  }

  /**
   * Recover a cancelled purchase bill
   * PATCH /v4/{company_id}/purchase_bills/{id}/recover
   */
  public async recover(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/purchase_bills/${id}/recover`,
      data: {},
    });
  }
}
