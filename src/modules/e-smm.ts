import { BaseModule, BaseModuleOptions } from './base-module';
import type { ApiResponse, ESMM } from '../types';

/**
 * ESmmModule: e-Makbuz (Serbest Meslek Makbuzu) endpoints.
 * https://apidocs.parasut.com/#tag/ESmms
 *
 * Note: paths use the plural `e_smms` segment per the V4 spec; the PDF route
 * uses `.pdf` (not `/pdf`) as documented at `showESmmPdf`.
 */
export class ESmmModule extends BaseModule {
  constructor(options: BaseModuleOptions) {
    super(options);
  }

  /**
   * Create an e-Makbuz.
   * POST /v4/{company_id}/e_smms
   */
  public async create(data: unknown): Promise<ApiResponse<unknown>> {
    return this.authorizedRequest<ApiResponse<unknown>>({
      method: 'post',
      url: `/v4/${this.companyId}/e_smms`,
      data,
    });
  }

  /**
   * Show an e-Makbuz.
   * GET /v4/{company_id}/e_smms/{id}
   */
  public async show(id: string, params: Record<string, unknown> = {}): Promise<ApiResponse<ESMM>> {
    return this.authorizedRequest<ApiResponse<ESMM>>({
      method: 'get',
      url: `/v4/${this.companyId}/e_smms/${id}`,
      params,
    });
  }

  /**
   * Show e-Makbuz PDF as raw bytes. Returns 204 (no content) until the PDF is
   * generated — poll until you receive an `ArrayBuffer`.
   * GET /v4/{company_id}/e_smms/{id}.pdf
   */
  public async showPdf(id: string, params: Record<string, unknown> = {}): Promise<ArrayBuffer | undefined> {
    return this.authorizedRequest<ArrayBuffer | undefined>({
      method: 'get',
      url: `/v4/${this.companyId}/e_smms/${id}.pdf`,
      params,
      responseType: 'arraybuffer',
    });
  }
}
