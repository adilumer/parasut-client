import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, Webhook } from '../types';

/**
 * WebhooksModule: /webhooks endpoints.
 * https://apidocs.parasut.com/#tag/Webhooks
 */
export class WebhooksModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all webhooks
   * GET /v4/{company_id}/webhooks
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<Webhook>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/webhooks`,
      params,
    });
  }

  /**
   * Get a specific webhook
   * GET /v4/{company_id}/webhooks/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<Webhook>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/webhooks/${id}`,
      params,
    });
  }

  /**
   * Create a webhook
   * POST /v4/{company_id}/webhooks
   */
  public async create(data: any): Promise<ApiResponse<Webhook>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/webhooks`,
      data,
    });
  }

  /**
   * Update a webhook
   * PUT /v4/{company_id}/webhooks/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<Webhook>> {
    return this.authorizedRequest({
      method: 'put',
      url: `/v4/${this.companyId}/webhooks/${id}`,
      data,
    });
  }

  /**
   * Delete a webhook
   * DELETE /v4/{company_id}/webhooks/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/webhooks/${id}`,
    });
  }
}
