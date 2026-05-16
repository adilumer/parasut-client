import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, Sharing } from '../types';

/**
 * SharingsModule: /sharings endpoints. Send a document to a contact by email
 * or as a public link.
 * https://apidocs.parasut.com/#tag/Sharings
 */
export class SharingsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Create a sharing.
   * POST /v4/{company_id}/sharings
   */
  public async create(data: unknown): Promise<ApiResponse<Sharing>> {
    return this.authorizedRequest<ApiResponse<Sharing>>({
      method: 'post',
      url: `/v4/${this.companyId}/sharings`,
      data,
    });
  }
}

