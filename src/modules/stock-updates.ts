import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, StockUpdate } from '../types';

/**
 * StockUpdatesModule: /stock_updates endpoints.
 * https://apidocs.parasut.com/#tag/StockUpdates
 */
export class StockUpdatesModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Create a stock update
   * POST /v4/{company_id}/stock_updates
   */
  public async create(data: any): Promise<ApiResponse<StockUpdate>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/stock_updates`,
      data,
    });
  }
}
