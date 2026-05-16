import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ApiListResponse, Company } from '../types';

/**
 * CompaniesModule: /companies endpoints. `list()` returns every company the
 * authenticated user can access; `get()` and `update()` operate on the
 * `companyId` configured for this client instance.
 * https://apidocs.parasut.com/#tag/Companies
 */
export class CompaniesModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }


  /**
   * List all companies (organizations) accessible to the user.
   * GET /v4/companies
   */
  public async list(params: Record<string, any> = {}): Promise<ApiListResponse<Company>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/companies`,
      params,
    });
  }

  /**
   * Get a company by ID.
   * GET /v4/companies/{company_id}
   */
  public async get(params: Record<string, any> = {}): Promise<ApiResponse<Company>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/companies/${this.companyId}`,
      params,
    });
  }

  /**
   * Update a company by ID.
   * PUT /v4/companies/{company_id}
   */
  public async update(data: any): Promise<ApiResponse<Company>> {
    return this.authorizedRequest({
      method: 'put',
      url: `/v4/companies/${this.companyId}`,
      data,
    });
  }
} 