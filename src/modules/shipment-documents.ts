import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, ShipmentDocument } from '../types';

/**
 * ShipmentDocumentsModule: /shipment_documents endpoints (irsaliye).
 * https://apidocs.parasut.com/#tag/ShipmentDocuments
 */
export class ShipmentDocumentsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all shipment documents
   * GET /v4/{company_id}/shipment_documents
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<ShipmentDocument>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/shipment_documents`,
      params,
    });
  }

  /**
   * Get a specific shipment document
   * GET /v4/{company_id}/shipment_documents/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<ShipmentDocument>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/shipment_documents/${id}`,
      params,
    });
  }

  /**
   * Create a shipment document
   * POST /v4/{company_id}/shipment_documents
   */
  public async create(data: any): Promise<ApiResponse<ShipmentDocument>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/shipment_documents`,
      data,
    });
  }

  /**
   * Update a shipment document
   * PUT /v4/{company_id}/shipment_documents/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<ShipmentDocument>> {
    return this.authorizedRequest({
      method: 'put',
      url: `/v4/${this.companyId}/shipment_documents/${id}`,
      data,
    });
  }

  /**
   * Delete a shipment document
   * DELETE /v4/{company_id}/shipment_documents/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/shipment_documents/${id}`,
    });
  }
}
