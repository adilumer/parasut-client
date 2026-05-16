import { ParasutApiError } from '../types';

/**
 * HTTP verbs supported by the transport.
 */
export type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

/**
 * Constructor options shared by every resource module.
 *
 * `xid` keys credential and rate-limit state in static caches so that all modules
 * created from the same `ParasutClient` share one OAuth session and one limiter.
 */
export interface BaseModuleOptions {
  xid: string | number;
  baseUrl?: string;
  companyId: string;
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  onTokenReceived?: (token: string, expiresAt: number, xid: string | number) => void;
}

/**
 * Per-request configuration accepted by `authorizedRequest`.
 *
 * `params` is serialized in JSON:API style — nested objects become bracketed keys,
 * e.g. `{ page: { number: 1, size: 25 } }` -> `page[number]=1&page[size]=25`.
 */
export interface AuthorizedRequestConfig<TBody = unknown> {
  method: HttpMethod;
  url: string;
  data?: TBody;
  params?: Record<string, unknown>;
  headers?: Record<string, string>;
  responseType?: 'json' | 'arraybuffer';
}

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

interface OAuthTokenResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  token_type?: string;
}

const DEFAULT_BASE_URL = 'https://api.parasut.com';
const TOKEN_EXPIRY_SKEW_MS = 60_000;
const RATE_LIMIT_REQUESTS = 10;
const RATE_LIMIT_WINDOW_MS = 10_000;
const JSON_API_MEDIA_TYPE = 'application/vnd.api+json';

/**
 * Sliding-window rate limiter — at most `limit` requests per `windowMs`.
 *
 * Mirrors Paraşüt's documented quota of 10 requests / 10 seconds. Awaiters block
 * until the oldest in-window timestamp ages out; ordering is FIFO by call site.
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

/**
 * Base class for every resource module. Handles OAuth, rate limiting, and
 * native-fetch transport so individual modules can stay one method per endpoint.
 */
export class BaseModule {
  private static readonly credStore: Record<string, CredentialEntry> = {};
  private static readonly rateLimiters: Record<string, RateLimiter> = {};

  private readonly xid: string | number;
  private readonly xidKey: string;
  private readonly baseUrl: string;

  protected readonly companyId: string;

  public onTokenReceived: ((token: string, expiresAt: number, xid: string | number) => void) | null = null;

  constructor(options: BaseModuleOptions) {
    this.onTokenReceived = options.onTokenReceived ?? null;
    this.xid = options.xid;
    this.xidKey = String(options.xid);
    this.companyId = options.companyId;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');

    if (options.xid != null) {
      if (!BaseModule.credStore[this.xidKey]) {
        BaseModule.credStore[this.xidKey] = {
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

      if (!BaseModule.rateLimiters[this.xidKey]) {
        BaseModule.rateLimiters[this.xidKey] = new RateLimiter(RATE_LIMIT_REQUESTS, RATE_LIMIT_WINDOW_MS);
      }
    }
  }

  /**
   * Inject a token obtained out-of-band (e.g. from a Redis cache shared across
   * processes). The xid must already be known to a module instance — call this
   * from a process that has constructed at least one module with the same xid.
   */
  public static updateToken(token: string, expiresAt: number, xid: string | number): void {
    const key = String(xid);
    const entry = BaseModule.credStore[key];
    if (!entry) {
      throw new Error(`No credentials found for xid: ${xid}`);
    }
    entry.accessToken = token;
    entry.tokenExpiresAt = expiresAt;
  }

  protected async getAccessToken(): Promise<string> {
    const cred = BaseModule.credStore[this.xidKey];
    if (cred?.accessToken && Date.now() < cred.tokenExpiresAt) {
      return cred.accessToken;
    }
    await this.authenticate();
    const fresh = BaseModule.credStore[this.xidKey]?.accessToken;
    if (!fresh) {
      throw new Error('Failed to obtain access token');
    }
    return fresh;
  }

  private async authenticate(): Promise<void> {
    const cred = BaseModule.credStore[this.xidKey];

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
        // Refresh failed (revoked, rotated, expired) — fall through to password.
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
    const tokenUrl = `${this.baseUrl}/oauth/token`;
    const formBody = new URLSearchParams();
    for (const [k, v] of Object.entries(body)) {
      formBody.append(k, v);
    }

    let response: Response;
    try {
      response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: formBody.toString(),
      });
    } catch (err) {
      throw new Error(`Authentication error: ${errorMessage(err)}`);
    }

    if (!response.ok) {
      throw new ParasutApiError(response.status, response.statusText, await readJsonOrText(response));
    }

    const json = (await response.json()) as OAuthTokenResponse;
    if (!json.access_token || typeof json.expires_in !== 'number') {
      throw new Error('Invalid authentication response');
    }

    const cred = BaseModule.credStore[this.xidKey];
    cred.accessToken = json.access_token;
    cred.tokenExpiresAt = Date.now() + (json.expires_in * 1000) - TOKEN_EXPIRY_SKEW_MS;
    if (json.refresh_token) {
      cred.refreshToken = json.refresh_token;
    }

    this.onTokenReceived?.(json.access_token, cred.tokenExpiresAt, this.xid);
  }

  /**
   * Issue an authenticated request through the shared transport. Resolves the
   * parsed JSON body, an `ArrayBuffer` (when `responseType === 'arraybuffer'`),
   * or `undefined` for empty responses (204, empty body).
   *
   * Non-2xx responses are converted into `ParasutApiError` carrying the parsed
   * JSON:API error body when one is present.
   */
  protected async authorizedRequest<T = unknown>(config: AuthorizedRequestConfig): Promise<T> {
    const token = await this.getAccessToken();

    const limiter = BaseModule.rateLimiters[this.xidKey];
    if (limiter) {
      await limiter.waitForSlot();
    }

    const url = this.buildUrl(config.url, config.params);
    const init: RequestInit = {
      method: config.method.toUpperCase(),
      headers: this.buildHeaders(token, config.headers, config.data !== undefined),
    };
    if (config.data !== undefined) {
      init.body = JSON.stringify(config.data);
    }

    let response: Response;
    try {
      response = await fetch(url, init);
    } catch (err) {
      throw new Error(`Request error: ${errorMessage(err)}`);
    }

    if (!response.ok) {
      throw new ParasutApiError(response.status, response.statusText, await readJsonOrText(response));
    }

    if (config.responseType === 'arraybuffer') {
      return (await response.arrayBuffer()) as unknown as T;
    }

    if (response.status === 204) {
      return undefined as unknown as T;
    }

    const text = await response.text();
    if (!text) {
      return undefined as unknown as T;
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      return text as unknown as T;
    }
  }

  private buildUrl(path: string, params?: Record<string, unknown>): string {
    const fullPath = path.startsWith('/') ? path : `/${path}`;
    const qs = params ? serializeParams(params) : '';
    return qs ? `${this.baseUrl}${fullPath}?${qs}` : `${this.baseUrl}${fullPath}`;
  }

  private buildHeaders(
    token: string,
    custom: Record<string, string> | undefined,
    hasBody: boolean,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: JSON_API_MEDIA_TYPE,
    };
    if (hasBody) {
      headers['Content-Type'] = JSON_API_MEDIA_TYPE;
    }
    if (custom) {
      for (const [k, v] of Object.entries(custom)) {
        headers[k] = v;
      }
    }
    return headers;
  }
}

/**
 * Serialize a flat or one-level-nested params object using JSON:API bracketed
 * keys. Arrays are joined with commas (the JSON:API default for `include`,
 * `fields`, etc.). `null` and `undefined` values are skipped.
 */
function serializeParams(params: Record<string, unknown>): string {
  const out: string[] = [];

  const append = (key: string, value: unknown): void => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      out.push(`${encodeURIComponent(key)}=${encodeURIComponent(value.join(','))}`);
      return;
    }
    if (typeof value === 'object') {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        append(`${key}[${k}]`, v);
      }
      return;
    }
    out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  };

  for (const [k, v] of Object.entries(params)) append(k, v);
  return out.join('&');
}

async function readJsonOrText(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return typeof err === 'string' ? err : String(err);
}
