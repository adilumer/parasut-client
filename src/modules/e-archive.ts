import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, EArchive } from '../types';

/**
 * EArchiveModule: /e_archives endpoints.
 * https://apidocs.parasut.com/#tag/EArchives
 */
export class EArchiveModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Create an e-Arşiv. Asynchronous: returns a `trackable_jobs` id you must
   * poll via `client.trackableJobs.get(id)` until status is `done`.
   * POST /v4/{company_id}/e_archives
   */
  public async create(data: unknown): Promise<ApiResponse<unknown>> {
    return this.authorizedRequest<ApiResponse<unknown>>({
      method: 'post',
      url: `/v4/${this.companyId}/e_archives`,
      data,
    });
  }

  /**
   * Show an e-Arşiv.
   * GET /v4/{company_id}/e_archives/{id}
   */
  public async show(id: string, params: Record<string, unknown> = {}): Promise<ApiResponse<EArchive>> {
    return this.authorizedRequest<ApiResponse<EArchive>>({
      method: 'get',
      url: `/v4/${this.companyId}/e_archives/${id}`,
      params,
    });
  }

  /**
   * Show e-Arşiv PDF as raw bytes. Returns 204 (no content) until the PDF is
   * generated — poll until you receive an `ArrayBuffer`.
   * GET /v4/{company_id}/e_archives/{id}/pdf
   */
  public async showPdf(id: string, params: Record<string, unknown> = {}): Promise<ArrayBuffer | undefined> {
    return this.authorizedRequest<ArrayBuffer | undefined>({
      method: 'get',
      url: `/v4/${this.companyId}/e_archives/${id}/pdf`,
      params,
      responseType: 'arraybuffer',
    });
  }
}
