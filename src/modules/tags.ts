import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, Tag } from '../types';

/**
 * TagsModule: /tags endpoints.
 * https://apidocs.parasut.com/#tag/Tags
 */
export class TagsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all tags
   * GET /v4/{company_id}/tags
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<Tag>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/tags`,
      params,
    });
  }

  /**
   * Get a specific tag
   * GET /v4/{company_id}/tags/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<Tag>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/tags/${id}`,
      params,
    });
  }

  /**
   * Create a tag
   * POST /v4/{company_id}/tags
   */
  public async create(data: any): Promise<ApiResponse<Tag>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/tags`,
      data,
    });
  }

  /**
   * Update a tag
   * PUT /v4/{company_id}/tags/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<Tag>> {
    return this.authorizedRequest({
      method: 'put',
      url: `/v4/${this.companyId}/tags/${id}`,
      data,
    });
  }

  /**
   * Delete a tag
   * DELETE /v4/{company_id}/tags/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/tags/${id}`,
    });
  }
}
