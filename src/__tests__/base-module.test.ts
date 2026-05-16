import { AuthorizedRequestConfig, BaseModule, BaseModuleOptions } from '../modules/base-module';
import { ParasutApiError } from '../types';
import {
  arrayBufferResponse,
  emptyResponse,
  errorResponse,
  installFetchMock,
  jsonResponse,
  jsonResponseFactory,
  readFormBody,
  splitUrl,
  type FetchMock,
} from './helpers/fetch-mock';

class TestableModule extends BaseModule {
  public callAuthorizedRequest<T = unknown>(config: AuthorizedRequestConfig): Promise<T> {
    return this.authorizedRequest<T>(config);
  }

  public callGetAccessToken(): Promise<string> {
    return this.getAccessToken();
  }
}

function makeOpts(overrides: Partial<BaseModuleOptions> = {}): BaseModuleOptions {
  return {
    xid: 'test-xid-base',
    companyId: '12345',
    clientId: 'cid',
    clientSecret: 'csecret',
    username: 'user@test.com',
    password: 'pass123',
    baseUrl: 'https://api.parasut.com',
    ...overrides,
  };
}

let fetchMock: FetchMock;

function mockTokenResponse(accessToken = 'tok_123', expiresIn = 7200, refreshToken = 'ref_456'): void {
  fetchMock.mockResolvedValueOnce(
    jsonResponse({ access_token: accessToken, token_type: 'bearer', expires_in: expiresIn, refresh_token: refreshToken }),
  );
}

beforeEach(() => {
  fetchMock = installFetchMock();
});

describe('BaseModule', () => {
  describe('OAuth token request', () => {
    it('POSTs application/x-www-form-urlencoded to /oauth/token with the password grant', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'oauth-pw-1' }));
      mockTokenResponse('tok_pw');
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: { ok: true } }));

      await mod.callAuthorizedRequest({ method: 'get', url: '/test' });

      const [tokenUrl, init] = fetchMock.mock.calls[0];
      expect(tokenUrl).toBe('https://api.parasut.com/oauth/token');
      expect(init?.method).toBe('POST');
      const headers = init?.headers as Record<string, string>;
      expect(headers['Content-Type']).toBe('application/x-www-form-urlencoded');

      const form = readFormBody(init);
      expect(form.get('grant_type')).toBe('password');
      expect(form.get('client_id')).toBe('cid');
      expect(form.get('client_secret')).toBe('csecret');
      expect(form.get('username')).toBe('user@test.com');
      expect(form.get('password')).toBe('pass123');
    });

    it('caches the token across requests until it expires', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'oauth-cache-1' }));
      mockTokenResponse('tok_cached');
      fetchMock.mockImplementation(jsonResponseFactory({ data: {} }));

      await mod.callAuthorizedRequest({ method: 'get', url: '/a' });
      await mod.callAuthorizedRequest({ method: 'get', url: '/b' });

      const tokenCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/oauth/token'));
      expect(tokenCalls).toHaveLength(1);
    });

    it('throws when credentials are missing', async () => {
      const mod = new TestableModule(makeOpts({
        xid: 'oauth-missing-1',
        clientId: '',
        clientSecret: '',
        username: '',
        password: '',
      }));

      await expect(mod.callGetAccessToken()).rejects.toThrow('Missing required authentication credentials');
    });

    it('maps an OAuth HTTP failure to ParasutApiError with the parsed body', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'oauth-fail-1' }));
      fetchMock.mockResolvedValueOnce(
        errorResponse(401, { errors: [{ title: 'Bad credentials' }] }, 'Unauthorized'),
      );

      try {
        await mod.callGetAccessToken();
        fail('expected ParasutApiError');
      } catch (err) {
        expect(err).toBeInstanceOf(ParasutApiError);
        const e = err as ParasutApiError;
        expect(e.status).toBe(401);
        expect(e.statusText).toBe('Unauthorized');
        expect(e.body).toEqual({ errors: [{ title: 'Bad credentials' }] });
      }
    });

    it('invokes onTokenReceived with the new token, expiry, and xid', async () => {
      const onToken = jest.fn();
      const mod = new TestableModule(makeOpts({ xid: 'oauth-cb-1', onTokenReceived: onToken }));
      mockTokenResponse('tok_cb');
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: {} }));

      await mod.callAuthorizedRequest({ method: 'get', url: '/test' });

      expect(onToken).toHaveBeenCalledWith('tok_cb', expect.any(Number), 'oauth-cb-1');
    });
  });

  describe('refresh token flow', () => {
    it('uses refresh_token grant when a refresh token is cached', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'oauth-ref-1' }));

      mockTokenResponse('tok_1', 1, 'ref_1');
      fetchMock.mockImplementation(jsonResponseFactory({ data: {} }));
      await mod.callAuthorizedRequest({ method: 'get', url: '/first' });

      BaseModule.updateToken('tok_1', Date.now() - 1000, 'oauth-ref-1');

      mockTokenResponse('tok_2', 7200, 'ref_2');
      await mod.callAuthorizedRequest({ method: 'get', url: '/second' });

      const tokenCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/oauth/token'));
      expect(tokenCalls).toHaveLength(2);
      const secondForm = readFormBody(tokenCalls[1][1]);
      expect(secondForm.get('grant_type')).toBe('refresh_token');
      expect(secondForm.get('refresh_token')).toBe('ref_1');
    });

    it('falls back to password grant when refresh_token is rejected', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'oauth-ref-fb-1' }));

      mockTokenResponse('tok_a', 1, 'ref_a');
      fetchMock.mockImplementation(jsonResponseFactory({ data: {} }));
      await mod.callAuthorizedRequest({ method: 'get', url: '/first' });

      BaseModule.updateToken('tok_a', Date.now() - 1000, 'oauth-ref-fb-1');

      // Refresh fails (401), then password succeeds, then a normal API response.
      fetchMock
        .mockResolvedValueOnce(errorResponse(401, { error: 'invalid_grant' }, 'Unauthorized'))
        .mockResolvedValueOnce(jsonResponse({ access_token: 'tok_b', expires_in: 7200, refresh_token: 'ref_b' }))
        .mockResolvedValueOnce(jsonResponse({ data: {} }));

      await mod.callAuthorizedRequest({ method: 'get', url: '/second' });

      const tokenCalls = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/oauth/token'));
      const lastForm = readFormBody(tokenCalls[tokenCalls.length - 1][1]);
      expect(lastForm.get('grant_type')).toBe('password');
    });
  });

  describe('updateToken', () => {
    it('updates an existing credential entry without throwing', () => {
      new TestableModule(makeOpts({ xid: 'upd-1' }));
      expect(() => BaseModule.updateToken('new_tok', Date.now() + 60_000, 'upd-1')).not.toThrow();
    });

    it('throws for an unknown xid', () => {
      expect(() => BaseModule.updateToken('x', 0, 'nonexistent-xid')).toThrow(
        'No credentials found for xid: nonexistent-xid',
      );
    });
  });

  describe('authorizedRequest', () => {
    it('attaches a Bearer Authorization header on every API call', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-bearer-1' }));
      mockTokenResponse('tok_bearer');
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: { id: '1' } }));

      await mod.callAuthorizedRequest({ method: 'get', url: '/v4/12345/contacts/1' });

      const [, init] = fetchMock.mock.calls[1];
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe('Bearer tok_bearer');
      expect(headers.Accept).toBe('application/vnd.api+json');
    });

    it('serializes nested params using JSON:API bracketed keys', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-params-1' }));
      mockTokenResponse();
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));

      await mod.callAuthorizedRequest({
        method: 'get',
        url: '/v4/12345/contacts',
        params: {
          page: { number: 2, size: 25 },
          filter: { name: 'Acme' },
          sort: '-created_at',
          include: 'contact_people',
        },
      });

      const url = String(fetchMock.mock.calls[1][0]);
      const { base, params } = splitUrl(url);
      expect(base).toBe('https://api.parasut.com/v4/12345/contacts');
      expect(params.get('page[number]')).toBe('2');
      expect(params.get('page[size]')).toBe('25');
      expect(params.get('filter[name]')).toBe('Acme');
      expect(params.get('sort')).toBe('-created_at');
      expect(params.get('include')).toBe('contact_people');
    });

    it('JSON-encodes the request body and sets Content-Type when data is present', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-body-1' }));
      mockTokenResponse();
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: { id: '1' } }, { status: 201 }));

      await mod.callAuthorizedRequest({
        method: 'post',
        url: '/v4/12345/contacts',
        data: { data: { type: 'contacts', attributes: { name: 'Acme' } } },
      });

      const [, init] = fetchMock.mock.calls[1];
      expect(init?.method).toBe('POST');
      const headers = init?.headers as Record<string, string>;
      expect(headers['Content-Type']).toBe('application/vnd.api+json');
      expect(typeof init?.body).toBe('string');
      expect(JSON.parse(init?.body as string)).toEqual({
        data: { type: 'contacts', attributes: { name: 'Acme' } },
      });
    });

    it('returns the parsed JSON body for 2xx responses', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-parse-1' }));
      mockTokenResponse();
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: { id: '7', type: 'contacts' } }));

      const result = await mod.callAuthorizedRequest<{ data: { id: string } }>({
        method: 'get',
        url: '/v4/12345/contacts/7',
      });
      expect(result).toEqual({ data: { id: '7', type: 'contacts' } });
    });

    it('returns undefined for 204 No Content responses', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-204-1' }));
      mockTokenResponse();
      fetchMock.mockResolvedValueOnce(emptyResponse(204));

      const result = await mod.callAuthorizedRequest({
        method: 'delete',
        url: '/v4/12345/contacts/7',
      });
      expect(result).toBeUndefined();
    });

    it('returns an ArrayBuffer when responseType is arraybuffer', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-pdf-1' }));
      mockTokenResponse();
      const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]); // %PDF
      fetchMock.mockResolvedValueOnce(arrayBufferResponse(pdfBytes));

      const result = await mod.callAuthorizedRequest<ArrayBuffer>({
        method: 'get',
        url: '/v4/12345/e_invoices/1.pdf',
        responseType: 'arraybuffer',
      });
      expect(result).toBeInstanceOf(ArrayBuffer);
      expect(new Uint8Array(result).slice(0, 4)).toEqual(pdfBytes);
    });

    it('merges custom headers with the default Authorization header', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'req-customh-1' }));
      mockTokenResponse();
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: {} }));

      await mod.callAuthorizedRequest({
        method: 'get',
        url: '/test',
        headers: { 'X-Custom': 'value' },
      });

      const [, init] = fetchMock.mock.calls[1];
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toMatch(/^Bearer /);
      expect(headers['X-Custom']).toBe('value');
    });
  });

  describe('error handling', () => {
    it('throws ParasutApiError with the parsed JSON body on HTTP failure', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'err-api-1' }));
      mockTokenResponse();
      const errorBody = {
        errors: [{ status: '422', code: 'validation', title: 'Invalid', detail: 'Name required' }],
      };
      fetchMock.mockResolvedValueOnce(errorResponse(422, errorBody, 'Unprocessable Entity'));

      try {
        await mod.callAuthorizedRequest({ method: 'post', url: '/test' });
        fail('expected ParasutApiError');
      } catch (err) {
        expect(err).toBeInstanceOf(ParasutApiError);
        const e = err as ParasutApiError;
        expect(e.status).toBe(422);
        expect(e.statusText).toBe('Unprocessable Entity');
        expect(e.body).toEqual(errorBody);
        expect(e.message).toBe('Request failed: 422 Unprocessable Entity');
      }
    });

    it('falls back to the raw text body when the error payload is not JSON', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'err-text-1' }));
      mockTokenResponse();
      fetchMock.mockResolvedValueOnce(errorResponse(500, '<html>error</html>', 'Internal Server Error'));

      try {
        await mod.callAuthorizedRequest({ method: 'get', url: '/test' });
        fail('expected ParasutApiError');
      } catch (err) {
        const e = err as ParasutApiError;
        expect(e.status).toBe(500);
        expect(e.body).toBe('<html>error</html>');
      }
    });

    it('throws a generic Error on transport failures (no Response)', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'err-net-1' }));
      mockTokenResponse();
      fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));

      await expect(
        mod.callAuthorizedRequest({ method: 'get', url: '/test' }),
      ).rejects.toThrow('Request error: ECONNREFUSED');
    });
  });

  describe('rate limiting', () => {
    it('does not block when calls are well under the 10/10s limit', async () => {
      const mod = new TestableModule(makeOpts({ xid: 'rl-under-1' }));
      mockTokenResponse('tok_rl', 99_999);
      fetchMock.mockImplementation(jsonResponseFactory({ data: {} }));

      const start = Date.now();
      for (let i = 0; i < 5; i++) {
        await mod.callAuthorizedRequest({ method: 'get', url: '/test' });
      }
      expect(Date.now() - start).toBeLessThan(1000);
    });
  });
});
