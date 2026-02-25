import axios from 'axios';
import { ParasutClient } from '../parasut-client';

jest.mock('axios');

const mockedAxios = axios as jest.Mocked<typeof axios>;

let mockAxiosInstance: {
  post: jest.Mock;
  get: jest.Mock;
  request: jest.Mock;
  defaults: Record<string, any>;
  interceptors: { request: { use: jest.Mock }; response: { use: jest.Mock } };
};

function defaultOpts(overrides: Record<string, any> = {}) {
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
  jest.clearAllMocks();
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

describe('ParasutClient', () => {
  describe('constructor', () => {
    it('sets default baseUrl', () => {
      const client = new ParasutClient(defaultOpts());
      expect(client.options.baseUrl).toBe('https://api.parasut.com');
    });

    it('sets default callbackUrl', () => {
      const client = new ParasutClient(defaultOpts());
      expect(client.options.callbackUrl).toBe('urn:ietf:wg:oauth:2.0:oob');
    });

    it('generates an xid when none provided', () => {
      const client = new ParasutClient(defaultOpts());
      expect(client.options.xid).toBeDefined();
      expect(String(client.options.xid)).toMatch(/^parasut-client-\d+$/);
    });

    it('respects provided xid', () => {
      const client = new ParasutClient(defaultOpts({ xid: 'my-xid' }));
      expect(client.options.xid).toBe('my-xid');
    });

    it('respects provided baseUrl', () => {
      const client = new ParasutClient(defaultOpts({ baseUrl: 'https://custom.api.com' }));
      expect(client.options.baseUrl).toBe('https://custom.api.com');
    });
  });

  describe('uninitialized proxy', () => {
    it('throws on module method access before initialize()', () => {
      const client = new ParasutClient(defaultOpts());
      expect(() => (client.contacts as any).list()).toThrow(
        /Cannot access contacts\.list before calling client\.initialize/,
      );
    });

    it('throws for different modules', () => {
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
        expect(() => (client as any)[mod].list()).toThrow(
          new RegExp(`Cannot access ${mod}\\.list before calling client\\.initialize`),
        );
      }
    });

    it('proxy does not interfere with await (then returns undefined)', async () => {
      const client = new ParasutClient(defaultOpts());
      // Accessing .then on the proxy should return undefined so it's not treated as a thenable
      const thenValue = (client.contacts as any).then;
      expect(thenValue).toBeUndefined();
    });
  });

  describe('initialize()', () => {
    function mockInitSequence() {
      // Auth token
      mockAxiosInstance.post.mockResolvedValue({
        data: { access_token: 'tok', expires_in: 7200, refresh_token: 'ref' },
      });

      // /v4/me
      mockAxiosInstance.get.mockResolvedValueOnce({
        data: { data: { id: '1', type: 'me', attributes: { name: 'Test' } } },
      });

      // /v4/companies (list)
      mockAxiosInstance.request.mockResolvedValue({
        data: {
          data: [{ id: '999', type: 'companies', attributes: { name: 'ACME' } }],
        },
      });
    }

    it('fetches user info and company list', async () => {
      mockInitSequence();
      const client = new ParasutClient(defaultOpts({ xid: 'init-1' }));
      await client.initialize();

      expect(client.userInfo).toEqual({ id: '1', type: 'me', attributes: { name: 'Test' } });
      expect(client.companyList).toHaveLength(1);
      expect(client.companyList[0].id).toBe('999');
    });

    it('modules are usable after initialize()', async () => {
      mockInitSequence();
      const client = new ParasutClient(defaultOpts({ xid: 'init-2' }));
      await client.initialize();

      // Should not throw -- modules are now real instances
      expect(() => client.contacts).not.toThrow();
      expect(typeof client.contacts.list).toBe('function');
      expect(typeof client.salesInvoice.create).toBe('function');
      expect(typeof client.products.get).toBe('function');
    });

    it('auto-selects first company when companyId not provided', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: { access_token: 'tok', expires_in: 7200 },
      });
      mockAxiosInstance.get.mockResolvedValueOnce({
        data: { data: { id: '1' } },
      });
      mockAxiosInstance.request.mockResolvedValue({
        data: { data: [{ id: '777', type: 'companies', attributes: { name: 'Auto' } }] },
      });

      const client = new ParasutClient(defaultOpts({ xid: 'init-autocompany', companyId: undefined }));
      await client.initialize();

      expect(client.options.companyId).toBe('777');
    });
  });

  describe('updateToken', () => {
    it('delegates to BaseModule.updateToken', async () => {
      // Initialize first to register credStore entry
      mockAxiosInstance.post.mockResolvedValue({
        data: { access_token: 'tok', expires_in: 7200 },
      });
      mockAxiosInstance.get.mockResolvedValueOnce({ data: { data: {} } });
      mockAxiosInstance.request.mockResolvedValue({ data: { data: [] } });

      const client = new ParasutClient(defaultOpts({ xid: 'upd-tok-1' }));
      await client.initialize();

      // Should not throw
      expect(() => client.updateToken('new_tok', Date.now() + 60000, 'upd-tok-1')).not.toThrow();
    });
  });

  describe('all expected modules exist', () => {
    it('has all 29 module properties', () => {
      const client = new ParasutClient(defaultOpts());
      const expectedModules = [
        'apiHome', 'companies', 'contacts', 'salesInvoice', 'salesOffer',
        'purchaseBills', 'bankFees', 'salaries', 'taxes', 'employees',
        'eInvoiceInboxes', 'eArchive', 'eInvoice', 'eSmm',
        'accounts', 'products', 'itemCategories', 'tags', 'warehouses',
        'transactions', 'shipmentDocuments', 'stockMovements', 'stockUpdates',
        'inventoryLevels', 'trackableJobs', 'webhooks', 'sharings',
      ];

      for (const mod of expectedModules) {
        expect(client).toHaveProperty(mod);
      }
    });
  });
});
