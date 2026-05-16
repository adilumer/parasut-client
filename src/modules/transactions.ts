import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, Transaction } from '../types';

/**
 * TransactionsModule: /transactions endpoints.
 * https://apidocs.parasut.com/#tag/Transactions
 */
export class TransactionsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Get a specific transaction
   * GET /v4/{company_id}/transactions/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<Transaction>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/transactions/${id}`,
      params,
    });
  }

  /**
   * Delete a transaction
   * DELETE /v4/{company_id}/transactions/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/transactions/${id}`,
    });
  }
}
