import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, Employee } from '../types';

/**
 * EmployeesModule: /employees endpoints.
 * https://apidocs.parasut.com/#tag/Employees
 */
export class EmployeesModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * List all employees
   * GET /v4/{company_id}/employees
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<Employee>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/employees`,
      params,
    });
  }

  /**
   * Get a specific employee
   * GET /v4/{company_id}/employees/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<Employee>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/employees/${id}`,
      params,
    });
  }

  /**
   * Create a new employee
   * POST /v4/{company_id}/employees
   */
  public async create(data: any): Promise<ApiResponse<Employee>> {
    return this.authorizedRequest({
      method: 'post',
      url: `/v4/${this.companyId}/employees`,
      data,
    });
  }

  /**
   * Update an employee
   * PUT /v4/{company_id}/employees/{id}
   */
  public async update(id: string, data: any): Promise<ApiResponse<Employee>> {
    return this.authorizedRequest({
      method: 'put',
      url: `/v4/${this.companyId}/employees/${id}`,
      data,
    });
  }

  /**
   * Delete an employee
   * DELETE /v4/{company_id}/employees/{id}
   */
  public async delete(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'delete',
      url: `/v4/${this.companyId}/employees/${id}`,
    });
  }

  /**
   * Archive an employee
   * PATCH /v4/{company_id}/employees/{id}/archive
   */
  public async archive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/employees/${id}/archive`,
    });
  }

  /**
   * Unarchive an employee
   * PATCH /v4/{company_id}/employees/{id}/unarchive
   */
  public async unarchive(id: string): Promise<void> {
    await this.authorizedRequest({
      method: 'patch',
      url: `/v4/${this.companyId}/employees/${id}/unarchive`,
    });
  }
}
