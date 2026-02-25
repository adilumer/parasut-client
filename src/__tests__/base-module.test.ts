import axios from 'axios';
import { BaseModule } from '../modules/base-module';
import { ParasutApiError } from '../types';

jest.mock('axios');

const mockedAxios = axios as jest.Mocked<typeof axios>;

const TEST_XID = 'test-xid-base';

function makeOpts(overrides: Record<string, any> = {}) {
  return {
    xid: TEST_XID,
    companyId: '12345',
    clientId: 'cid',
    clientSecret: 'csecret',
    username: 'user@test.com',
    password: 'pass123',
    baseUrl: 'https://api.parasut.com',
    ...overrides,
  };
}

/**
 * Expose protected/private methods for testing via a thin subclass.
 */
class TestableModule extends BaseModule {
  public callAuthorizedRequest(config: Parameters<BaseModule['authorizedRequest']>[0]) {
    return this.authorizedRequest(config);
  }

  public callGetAccessToken() {
    return this.getAccessToken();
  }
}

let mockAxiosInstance: {
  post: jest.Mock;
  get: jest.Mock;
  request: jest.Mock;
  defaults: Record<string, any>;
  interceptors: { request: { use: jest.Mock }; response: { use: jest.Mock } };
};

beforeEach(() => {
  jest.clearAllMocks();
  // Reset the static credStore between tests by constructing with a fresh xid
  mockAxiosInstance = {
    post: jest.fn(),
    get: jest.fn(),
    request: jest.fn(),
    defaults: {},
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  };
  mockedAxios.create.mockReturnValue(mockAxiosInstance as any);
});

function mockTokenResponse(accessToken = 'tok_123', expiresIn = 7200, refreshToken = 'ref_456') {
  mockAxiosInstance.post.mockResolvedValueOnce({
    data: { access_token: accessToken, expires_in: expiresIn, refresh_token: refreshToken },
  });
}

describe('BaseModule', () => {
  describe('constructor', () => {
    it('creates an axios instance with the base URL', () => {
      new TestableModule(makeOpts({ xid: 'ctor-1' }));
      expect(mockedAxios.create).toHaveBeenCalledWith({ baseURL: 'https://api.parasut.com' });
    });

    it('uses default base URL when none provided', () => {
      new TestableModule(makeOpts({ xid: 'ctor-2', baseUrl: undefined }));
      expect(mockedAxios.create).toHaveBeenCalledWith({ baseURL: 'https://api.parasut.com' });
    });
  });

  describe('authentication - password grant', () => {
    it('authenticates with password grant on first request', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'auth-pw-1' }));
      mockTokenResponse('tok_pw');
      mockAxiosInstance.request.mockResolvedValueOnce({ data: { ok: true } });

      await mod.callAuthorizedRequest({ method: 'get', url: '/test' });

      expect(mockAxiosInstance.post).toHaveBeenCalledWith(
        '/oauth/token',
        expect.objectContaining({
          grant_type: 'password',
          client_id: 'cid',
          client_secret: 'csecret',
          username: 'user@test.com',
          password: 'pass123',
        }),
        expect.any(Object),
      );
    });

    it('caches the token and reuses it without re-authenticating', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'auth-cache-1' }));
      mockTokenResponse('tok_cached');
      mockAxiosInstance.request.mockResolvedValue({ data: {} });

      await mod.callAuthorizedRequest({ method: 'get', url: '/a' });
      await mod.callAuthorizedRequest({ method: 'get', url: '/b' });

      expect(mockAxiosInstance.post).toHaveBeenCalledTimes(1);
      expect(mockAxiosInstance.request).toHaveBeenCalledTimes(2);
    });

    it('throws when credentials are missing', async () => {
      const mod = new TestableModule(makeOpts({
        xid: 'auth-missing-1',
        clientId: undefined,
        clientSecret: undefined,
        username: undefined,
        password: undefined,
      }));

      await expect(mod.callGetAccessToken()).rejects.toThrow('Missing required authentication credentials');
    });

    it('throws ParasutApiError on auth HTTP failure', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'auth-fail-1' }));
      mockAxiosInstance.post.mockRejectedValueOnce({
        response: {
          status: 401,
          statusText: 'Unauthorized',
          data: { errors: [{ title: 'Bad credentials' }] },
        },
      });

      await expect(mod.callGetAccessToken()).rejects.toThrow(ParasutApiError);
      try {
        await mod.callGetAccessToken();
      } catch (e: any) {
        // Second call also fails since first didn't store a token, but credStore check happens first
      }
    });

    it('calls onTokenReceived callback after successful auth', async () => {
      const onToken = jest.fn();
      const mod = new TestableModule(makeOpts({ xid: 'auth-cb-1', onTokenReceived: onToken }));
      mockTokenResponse('tok_cb', 7200, 'ref_cb');
      mockAxiosInstance.request.mockResolvedValueOnce({ data: {} });

      await mod.callAuthorizedRequest({ method: 'get', url: '/test' });

      expect(onToken).toHaveBeenCalledWith('tok_cb', expect.any(Number), 'auth-cb-1');
    });
  });

  describe('authentication - refresh token', () => {
    it('uses refresh_token when available instead of password grant', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'auth-ref-1' }));

      // First call: password grant (stores refresh token)
      mockTokenResponse('tok_1', 1, 'ref_1'); // expires_in=1 so it expires almost immediately
      mockAxiosInstance.request.mockResolvedValue({ data: {} });
      await mod.callAuthorizedRequest({ method: 'get', url: '/first' });

      // Manually expire the token
      BaseModule.updateToken('tok_1', Date.now() - 1000, 'auth-ref-1');

      // Second call: should try refresh_token
      mockTokenResponse('tok_2', 7200, 'ref_2');
      await mod.callAuthorizedRequest({ method: 'get', url: '/second' });

      const secondAuthCall = mockAxiosInstance.post.mock.calls[1];
      expect(secondAuthCall[1]).toEqual(
        expect.objectContaining({
          grant_type: 'refresh_token',
          refresh_token: 'ref_1',
        }),
      );
    });

    it('falls back to password grant when refresh fails', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'auth-ref-fallback-1' }));

      // First: password grant
      mockTokenResponse('tok_a', 1, 'ref_a');
      mockAxiosInstance.request.mockResolvedValue({ data: {} });
      await mod.callAuthorizedRequest({ method: 'get', url: '/first' });

      // Expire
      BaseModule.updateToken('tok_a', Date.now() - 1000, 'auth-ref-fallback-1');

      // Refresh fails, then password succeeds
      mockAxiosInstance.post
        .mockRejectedValueOnce(new Error('refresh failed'))
        .mockResolvedValueOnce({
          data: { access_token: 'tok_b', expires_in: 7200, refresh_token: 'ref_b' },
        });

      await mod.callAuthorizedRequest({ method: 'get', url: '/second' });

      const thirdAuthCall = mockAxiosInstance.post.mock.calls[2];
      expect(thirdAuthCall[1]).toEqual(
        expect.objectContaining({ grant_type: 'password' }),
      );
    });
  });

  describe('updateToken', () => {
    it('updates existing credential entry', () => {
      new TestableModule(makeOpts({ xid: 'upd-1' }));
      BaseModule.updateToken('new_tok', Date.now() + 60000, 'upd-1');
      // No throw means success
    });

    it('throws for unknown xid', () => {
      expect(() => BaseModule.updateToken('x', 0, 'nonexistent')).toThrow(
        'No credentials found for xid: nonexistent',
      );
    });
  });

  describe('authorizedRequest', () => {
    it('sends authorization header with bearer token', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-header-1' }));
      mockTokenResponse('tok_bearer');
      mockAxiosInstance.request.mockResolvedValueOnce({ data: { result: 1 } });

      await mod.callAuthorizedRequest({ method: 'get', url: '/endpoint' });

      expect(mockAxiosInstance.request).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: 'Bearer tok_bearer' }),
        }),
      );
    });

    it('passes method, url, data, params through', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-pass-1' }));
      mockTokenResponse();
      mockAxiosInstance.request.mockResolvedValueOnce({ data: {} });

      await mod.callAuthorizedRequest({
        method: 'post',
        url: '/v4/12345/contacts',
        data: { name: 'test' },
        params: { page: 1 },
      });

      expect(mockAxiosInstance.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'post',
          url: '/v4/12345/contacts',
          data: { name: 'test' },
          params: { page: 1 },
        }),
      );
    });

    it('returns response.data', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-data-1' }));
      mockTokenResponse();
      mockAxiosInstance.request.mockResolvedValueOnce({ data: { data: { id: '1' } } });

      const result = await mod.callAuthorizedRequest({ method: 'get', url: '/test' });
      expect(result).toEqual({ data: { id: '1' } });
    });

    it('merges custom headers with auth header', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-customh-1' }));
      mockTokenResponse();
      mockAxiosInstance.request.mockResolvedValueOnce({ data: {} });

      await mod.callAuthorizedRequest({
        method: 'get',
        url: '/test',
        headers: { 'X-Custom': 'value' },
      });

      expect(mockAxiosInstance.request).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: expect.any(String),
            'X-Custom': 'value',
          }),
        }),
      );
    });
  });

  describe('error handling', () => {
    it('throws ParasutApiError with full body on HTTP errors', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'err-api-1' }));
      mockTokenResponse();
      const errorBody = {
        errors: [{ status: '422', code: 'validation', title: 'Invalid', detail: 'Name required' }],
      };
      mockAxiosInstance.request.mockRejectedValueOnce({
        response: { status: 422, statusText: 'Unprocessable Entity', data: errorBody },
      });

      try {
        await mod.callAuthorizedRequest({ method: 'post', url: '/test' });
        fail('Should have thrown');
      } catch (e) {
        expect(e).toBeInstanceOf(ParasutApiError);
        const err = e as ParasutApiError;
        expect(err.status).toBe(422);
        expect(err.statusText).toBe('Unprocessable Entity');
        expect(err.body).toEqual(errorBody);
        expect(err.message).toBe('Request failed: 422 Unprocessable Entity');
      }
    });

    it('throws generic Error on network errors (no response)', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'err-net-1' }));
      mockTokenResponse();
      mockAxiosInstance.request.mockRejectedValueOnce(new Error('ECONNREFUSED'));

      await expect(
        mod.callAuthorizedRequest({ method: 'get', url: '/test' }),
      ).rejects.toThrow('Request error: ECONNREFUSED');
    });
  });

  describe('rate limiting', () => {
    it('does not block when under limit', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'rl-under-1' }));
      mockTokenResponse('tok_rl', 99999);
      mockAxiosInstance.request.mockResolvedValue({ data: {} });

      const start = Date.now();
      for (let i = 0; i < 5; i++) {
        await mod.callAuthorizedRequest({ method: 'get', url: '/test' });
      }
      const elapsed = Date.now() - start;

      // 5 requests well under the 10/10s limit should complete nearly instantly
      expect(elapsed).toBeLessThan(1000);
    });
  });
});
