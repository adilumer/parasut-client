import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiListResponse, InventoryLevel } from '../types';

/**
 * InventoryLevelsModule: per-product inventory levels.
 * https://apidocs.parasut.com/#tag/InventoryLevels
 */
export class InventoryLevelsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List inventory levels for a product
   * GET /v4/{company_id}/product/{product_id}/inventory_levels
   */
  public async list(productId: string, params: Record<string, any> = {}): Promise<ApiListResponse<InventoryLevel>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/product/${productId}/inventory_levels`,
      params,
    });
  }
}
