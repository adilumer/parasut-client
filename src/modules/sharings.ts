import { BaseModule } from './base-module';
import type { ApiResponse, Sharing } from '../types';

/**
 * SharingsModule: Handles all /sharings endpoints.
 */
export class SharingsModule extends BaseModule {
  constructor(options: any) {
    super(options);
  }

  /**
   * Create a sharing (send document via email/link)
   * POST /v4/{company_id}/sharings
   */
  public async create(data: any): Promise<ApiResponse<Sharing>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/sharings`,
      data,
    });
  }
}
