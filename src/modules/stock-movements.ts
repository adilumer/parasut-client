import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, StockMovement } from '../types';

/**
 * StockMovementsModule: /stock_movements endpoints.
 * https://apidocs.parasut.com/#tag/StockMovements
 */
export class StockMovementsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all stock movements
   * GET /v4/{company_id}/stock_movements
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<StockMovement>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/stock_movements`,
      params,
    });
  }

  /**
   * Create a stock movement
   * POST /v4/{company_id}/stock_movements
   */
  public async create(data: any): Promise<ApiResponse<StockMovement>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/stock_movements`,
      data,
    });
  }
}
