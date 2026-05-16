import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, TrackableJob } from '../types';

/**
 * TrackableJobsModule: /trackable_jobs endpoints — used to poll the status of
 * asynchronous operations such as e-Fatura/e-Arşiv/e-Makbuz creation. The
 * returned `id` is valid for 15 minutes after creation.
 * https://apidocs.parasut.com/#tag/TrackableJobs
 */
export class TrackableJobsModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Get a specific trackable job
   * GET /v4/{company_id}/trackable_jobs/{id}
   */
  public async get(id: string, params: Record<string, any> = {}): Promise<ApiResponse<TrackableJob>> {
    return this.authorizedRequest({
      method: 'get',
      url: `/v4/${this.companyId}/trackable_jobs/${id}`,
      params,
    });
  }
}
