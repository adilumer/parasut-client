import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, Salary } from '../types';

/**
 * SalariesModule: /salaries endpoints.
 * https://apidocs.parasut.com/#tag/Salaries
 */
export class SalariesModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all salaries
   * GET /v4/{company_id}/salaries
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<Salary>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/salaries`,
      params,
    });
  }

  /**
   * Get a specific salary
   * GET /v4/{company_id}/salaries/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<Salary>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/salaries/${id}`,
      params,
    });
  }

  /**
   * Create a new salary
   * POST /v4/{company_id}/salaries
   */
  public async create(data: any): Promise<ApiResponse<Salary>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/salaries`,
      data,
    });
  }

  /**
   * Update a salary
   * PUT /v4/{company_id}/salaries/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<Salary>> {
    return this.authorizedRequest({
      method: 'put',
      url: `/v4/${this.companyId}/salaries/${id}`,
      data,
    });
  }

  /**
   * Delete a salary
   * DELETE /v4/{company_id}/salaries/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/salaries/${id}`,
    });
  }

  /**
   * Archive a salary
   * PATCH /v4/{company_id}/salaries/{id}/archive
   */
  public async archive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/salaries/${id}/archive`,
    });
  }

  /**
   * Unarchive a salary
   * PATCH /v4/{company_id}/salaries/{id}/unarchive
   */
  public async unarchive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/salaries/${id}/unarchive`,
    });
  }

  /**
   * Create payment for a salary
   * POST /v4/{company_id}/salaries/{id}/payments
   */
  public async createPayment(id: string, data: any): Promise<ApiResponse<any>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/salaries/${id}/payments`,
      data,
    });
  }
}
