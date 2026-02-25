import axios from 'axios';
import { ParasutApiError } from '../types';

type AxiosInstance = ReturnType<typeof axios.create>;

interface CredentialEntry {
  accessToken?: string;
  refreshToken?: string;
  tokenExpiresAt: number;
  companyId: string;
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  baseUrl: string;
}

/**
 * Sliding window rate limiter: max `limit` requests per `windowMs`.
 */
class RateLimiter {
  private timestamps: number[] = [];

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  async waitForSlot(): Promise<void> {
    while (true) {
      const now = Date.now();
      this.timestamps = this.timestamps.filter(t => now - t < this.windowMs);

      if (this.timestamps.length < this.limit) {
        this.timestamps.push(now);
        return;
      }

      const oldestInWindow = this.timestamps[0];
      const waitMs = this.windowMs - (now - oldestInWindow) + 10;
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
  }
}

export class BaseModule {
  private static credStore: Record<string, CredentialEntry> = {};

  /** 10 requests per 10 seconds, shared across all modules of the same client instance */
  private static rateLimiters: Record<string, RateLimiter> = {};

  private xid: number | string;
  private baseUrl: string;

  protected axios: AxiosInstance;
  protected companyId: string;

  public onTokenReceived: ((token: string, expiresAt: number, xid: string | number) => void) | null = null;

  constructor(options: any) {
    this.onTokenReceived = options.onTokenReceived || null;
    this.xid = options.xid;
    this.companyId = options.companyId;
    this.baseUrl = options.baseUrl || 'https://api.parasut.com';
    this.axios = axios.create({ baseURL: this.baseUrl });

    if (this.xid != null) {
      if (!BaseModule.credStore[this.xid]) {
        BaseModule.credStore[this.xid] = {
          accessToken: undefined,
          refreshToken: undefined,
          tokenExpiresAt: 0,
          companyId: this.companyId,
          clientId: options.clientId,
          clientSecret: options.clientSecret,
          username: options.username,
          password: options.password,
          baseUrl: this.baseUrl,
        };
      }

      if (!BaseModule.rateLimiters[this.xid]) {
        BaseModule.rateLimiters[this.xid] = new RateLimiter(10, 10_000);
      }
    }
  }

  public static updateToken(token: string, expiresAt: number, xid: string | number): void {
    if (!BaseModule.credStore[xid]) {
      throw new Error(`No credentials found for xid: ${xid}`);
    }
    BaseModule.credStore[xid].accessToken = token;
    BaseModule.credStore[xid].tokenExpiresAt = expiresAt;
  }

  protected async getAccessToken(): Promise<string> {
    const now = Date.now();
    const cred = BaseModule.credStore[this.xid];
    if (cred?.accessToken && now < cred.tokenExpiresAt) {
      return cred.accessToken;
    }
    await this.authenticate();
    if (!BaseModule.credStore[this.xid]?.accessToken) {
      throw new Error('Failed to obtain access token');
    }
    return BaseModule.credStore[this.xid].accessToken!;
  }

  private async authenticate(): Promise<void> {
    const cred = BaseModule.credStore[this.xid];

    // Try refresh_token first if we have one
    if (cred?.refreshToken) {
      try {
        await this.tokenRequest({
          grant_type: 'refresh_token',
          client_id: cred.clientId,
          client_secret: cred.clientSecret,
          refresh_token: cred.refreshToken,
        });
        return;
      } catch {
        // refresh failed -- fall through to password grant
      }
    }

    if (!cred?.clientId || !cred?.clientSecret || !cred?.username || !cred?.password) {
      throw new Error('Missing required authentication credentials');
    }

    await this.tokenRequest({
      grant_type: 'password',
      client_id: cred.clientId,
      client_secret: cred.clientSecret,
      username: cred.username,
      password: cred.password,
    });
  }

  private async tokenRequest(body: Record<string, string>): Promise<void> {
    try {
      const response = await this.axios.post('/oauth/token', body, {
        baseURL: this.baseUrl,
        headers: { 'Content-Type': 'application/json' },
      });

      const { access_token, expires_in, refresh_token } = response.data as any;
      if (!access_token || !expires_in) {
        throw new Error('Invalid authentication response');
      }

      const cred = BaseModule.credStore[this.xid];
      cred.accessToken = access_token;
      cred.tokenExpiresAt = Date.now() + (expires_in * 1000) - 60_000;
      if (refresh_token) {
        cred.refreshToken = refresh_token;
      }

      this.onTokenReceived?.(access_token, cred.tokenExpiresAt, this.xid);
    } catch (error: any) {
      if (error.response) {
        throw new ParasutApiError(
          error.response.status,
          error.response.statusText,
          error.response.data,
        );
      }
      throw new Error(`Authentication error: ${error.message}`);
    }
  }

  /**
   * Orchestrates HTTP requests with auth, rate limiting, and structured error handling.
   */
  protected async authorizedRequest<T = any>(config: {
    method: 'get' | 'post' | 'put' | 'patch' | 'delete';
    url: string;
    data?: any;
    params?: Record<string, any>;
    headers?: Record<string, string>;
    responseType?: 'arraybuffer' | 'blob' | 'document' | 'json' | 'text' | 'stream';
  }): Promise<T> {
    const token = await this.getAccessToken();

    const limiter = BaseModule.rateLimiters[this.xid];
    if (limiter) {
      await limiter.waitForSlot();
    }

    const headers = {
      Authorization: `Bearer ${token}`,
      ...(config.headers || {}),
    };

    try {
      const response = await this.axios.request({
        method: config.method,
        url: config.url,
        data: config.data,
        params: config.params,
        headers,
        responseType: config.responseType,
      });
      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new ParasutApiError(
          error.response.status,
          error.response.statusText,
          error.response.data,
        );
      }
      throw new Error(`Request error: ${error.message}`);
    }
  }
}
