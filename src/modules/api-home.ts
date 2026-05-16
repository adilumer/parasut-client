import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse } from '../types';

/**
 * ApiHomeModule: the API entry point.
 * https://apidocs.parasut.com/#operation/showMe
 */
export class ApiHomeModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Fetch the authenticated user's profile and links to top-level resources.
   * GET /v4/me
   */
  public async get(): Promise<ApiResponse<unknown>> {
    return this.authorizedRequest<ApiResponse<unknown>>({
      method: 'get',
      url: '/v4/me',
    });
  }
}
