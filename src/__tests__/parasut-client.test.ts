import { ParasutClient, ParasutClientOptions } from '../parasut-client';
import { installFetchMock, jsonResponse, type FetchMock } from './helpers/fetch-mock';

let fetchMock: FetchMock;

function defaultOpts(overrides: Partial<ParasutClientOptions> = {}): ParasutClientOptions {
  return {
    clientId: 'cid',
    clientSecret: 'csec',
    username: 'u@test.com',
    password: 'pw',
    companyId: '999',
    ...overrides,
  };
}

beforeEach(() => {
  fetchMock = installFetchMock();
});

describe('ParasutClient', () => {
  describe('constructor', () => {
    it('uses api.parasut.com as the default baseUrl', () => {
      const client = new ParasutClient(defaultOpts());
      expect(client.options.baseUrl).toBe('https://api.parasut.com');
    });

    it('uses the documented oob redirect as the default callbackUrl', () => {
      const client = new ParasutClient(defaultOpts());
      expect(client.options.callbackUrl).toBe('urn:ietf:wg:oauth:2.0:oob');
    });

    it('generates a parasut-client-* xid when none is provided', () => {
      const client = new ParasutClient(defaultOpts());
      expect(client.options.xid).toBeDefined();
      expect(String(client.options.xid)).toMatch(/^parasut-client-\d+$/);
    });

    it('respects an explicitly provided xid', () => {
      const client = new ParasutClient(defaultOpts({ xid: 'my-xid' }));
      expect(client.options.xid).toBe('my-xid');
    });

    it('respects an explicitly provided baseUrl', () => {
      const client = new ParasutClient(defaultOpts({ baseUrl: 'https://custom.api.com' }));
      expect(client.options.baseUrl).toBe('https://custom.api.com');
    });
  });

  describe('uninitialized proxy', () => {
    it('throws on module method access before initialize()', () => {
      const client = new ParasutClient(defaultOpts());
      expect(() => (client.contacts as unknown as { list: () => unknown }).list()).toThrow(
        /Cannot access contacts\.list before calling client\.initialize/,
      );
    });

    it('throws for every documented module slot', () => {
      const client = new ParasutClient(defaultOpts());

      const modules = [
        'salesInvoice', 'salesOffer', 'contacts', 'products', 'accounts',
        'purchaseBills', 'bankFees', 'salaries', 'taxes', 'employees',
        'warehouses', 'tags', 'itemCategories', 'transactions',
        'shipmentDocuments', 'stockMovements', 'stockUpdates',
        'inventoryLevels', 'trackableJobs', 'webhooks', 'sharings',
        'eInvoice', 'eArchive', 'eSmm', 'eInvoiceInboxes',
      ];

      for (const mod of modules) {
        expect(() => (client as unknown as Record<string, { list: () => unknown }>)[mod].list()).toThrow(
          new RegExp(`Cannot access ${mod}\\.list before calling client\\.initialize`),
        );
      }
    });

    it('does not turn the proxy into a thenable (.then is undefined)', async () => {
      const client = new ParasutClient(defaultOpts());
      const thenValue = (client.contacts as unknown as { then?: unknown }).then;
      expect(thenValue).toBeUndefined();
    });
  });

  describe('initialize()', () => {
    function mockInitSequence(opts: { meId?: string; companyId?: string } = {}): void {
      const meId = opts.meId ?? '1';
      const companyId = opts.companyId ?? '999';

      // 1) /oauth/token
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ access_token: 'tok', token_type: 'bearer', expires_in: 7200, refresh_token: 'ref' }),
      );
      // 2) GET /v4/me
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ data: { id: meId, type: 'me', attributes: { name: 'Test' } } }),
      );
      // 3) GET /v4/companies
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ data: [{ id: companyId, type: 'companies', attributes: { name: 'ACME' } }] }),
      );
    }

    it('fetches user info and the user company list', async () => {
      mockInitSequence();
      const client = new ParasutClient(defaultOpts({ xid: 'init-1' }));
      await client.initialize();

      expect(client.userInfo).toEqual({ id: '1', type: 'me', attributes: { name: 'Test' } });
      expect(client.companyList).toHaveLength(1);
      expect(client.companyList[0].id).toBe('999');
    });

    it('exposes real module instances after initialize()', async () => {
      mockInitSequence();
      const client = new ParasutClient(defaultOpts({ xid: 'init-2' }));
      await client.initialize();

      expect(() => client.contacts).not.toThrow();
      expect(typeof client.contacts.list).toBe('function');
      expect(typeof client.salesInvoice.create).toBe('function');
      expect(typeof client.products.get).toBe('function');
    });

    it('auto-selects the first company when companyId is omitted', async () => {
      mockInitSequence({ companyId: '777' });
      const client = new ParasutClient(defaultOpts({ xid: 'init-autocompany', companyId: undefined }));
      await client.initialize();

      expect(client.options.companyId).toBe('777');
    });

    it('throws when the user has no accessible companies and no companyId was provided', async () => {
      // 1) /oauth/token
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ access_token: 'tok', token_type: 'bearer', expires_in: 7200 }),
      );
      // 2) GET /v4/me
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: { id: '1' } }));
      // 3) GET /v4/companies — empty
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));

      const client = new ParasutClient(defaultOpts({ xid: 'init-nocompanies', companyId: undefined }));
      await expect(client.initialize()).rejects.toThrow(/no companies/i);
    });
  });

  describe('updateToken', () => {
    it('delegates to BaseModule.updateToken once a module has registered the xid', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ access_token: 'tok', token_type: 'bearer', expires_in: 7200 }),
      );
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: {} }));
      fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));

      const client = new ParasutClient(defaultOpts({ xid: 'upd-tok-1' }));
      await client.initialize();

      expect(() => client.updateToken('new_tok', Date.now() + 60_000, 'upd-tok-1')).not.toThrow();
    });
  });

  describe('expected module slots', () => {
    it('exposes all 27 documented module slots', () => {
      const client = new ParasutClient(defaultOpts());
      const expectedModules = [
        'apiHome', 'companies', 'contacts', 'salesInvoice', 'salesOffer',
        'purchaseBills', 'bankFees', 'salaries', 'taxes', 'employees',
        'eInvoiceInboxes', 'eArchive', 'eInvoice', 'eSmm',
        'accounts', 'products', 'itemCategories', 'tags', 'warehouses',
        'transactions', 'shipmentDocuments', 'stockMovements', 'stockUpdates',
        'inventoryLevels', 'trackableJobs', 'webhooks', 'sharings',
      ];
      expect(expectedModules).toHaveLength(27);

      for (const mod of expectedModules) {
        expect(client).toHaveProperty(mod);
      }
    });
  });
});
