import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, ItemCategory } from '../types';

/**
 * ItemCategoriesModule: /item_categories endpoints (product/contact taxonomy).
 * https://apidocs.parasut.com/#tag/ItemCategories
 */
export class ItemCategoriesModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all item categories
   * GET /v4/{company_id}/item_categories
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<ItemCategory>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/item_categories`,
      params,
    });
  }

  /**
   * Get a specific item category
   * GET /v4/{company_id}/item_categories/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<ItemCategory>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/item_categories/${id}`,
      params,
    });
  }

  /**
   * Create an item category
   * POST /v4/{company_id}/item_categories
   */
  public async create(data: any): Promise<ApiResponse<ItemCategory>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/item_categories`,
      data,
    });
  }

  /**
   * Update an item category
   * PUT /v4/{company_id}/item_categories/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<ItemCategory>> {
    return this.authorizedRequest({
      method: 'put',
      url: `/v4/${this.companyId}/item_categories/${id}`,
      data,
    });
  }

  /**
   * Delete an item category
   * DELETE /v4/{company_id}/item_categories/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/item_categories/${id}`,
    });
  }
}
