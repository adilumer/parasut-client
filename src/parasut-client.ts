import { BaseModule, BaseModuleOptions } from './modules/base-module';
import { SalesOfferModule } from './modules/sales-offer';
import { SalesInvoiceModule } from './modules/sales-invoice';
import { CompaniesModule } from './modules/companies';
import { ApiHomeModule } from './modules/api-home';
import { ContactsModule } from './modules/contacts';
import { PurchaseBillsModule } from './modules/purchase-bills';
import { BankFeesModule } from './modules/bank-fees';
import { SalariesModule } from './modules/salaries';
import { TaxesModule } from './modules/taxes';
import { EmployeesModule } from './modules/employees';
import { EInvoiceInboxesModule } from './modules/e-invoice-inboxes';
import { EArchiveModule } from './modules/e-archive';
import { EInvoiceModule } from './modules/e-invoice';
import { ESmmModule } from './modules/e-smm';
import { AccountsModule } from './modules/accounts';
import { ProductsModule } from './modules/products';
import { ItemCategoriesModule } from './modules/item-categories';
import { TagsModule } from './modules/tags';
import { WarehousesModule } from './modules/warehouses';
import { TransactionsModule } from './modules/transactions';
import { ShipmentDocumentsModule } from './modules/shipment-documents';
import { StockMovementsModule } from './modules/stock-movements';
import { StockUpdatesModule } from './modules/stock-updates';
import { InventoryLevelsModule } from './modules/inventory-levels';
import { TrackableJobsModule } from './modules/trackable-jobs';
import { WebhooksModule } from './modules/webhooks';
import { SharingsModule } from './modules/sharings';
import type { Company } from './types';

/**
 * Public configuration accepted by `new ParasutClient(...)`. `xid`, `baseUrl`,
 * and `callbackUrl` are optional at call time but always populated on the
 * resolved options object you can read back via `client.options`.
 */
export interface ParasutClientOptions {
  xid?: string | number;
  callbackUrl?: string;
  companyId?: string;
  baseUrl?: string;
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  onTokenReceived?: (token: string, expiresAt: number, xid: string | number) => void;
}

type ResolvedOptions = ParasutClientOptions & {
  xid: string | number;
  baseUrl: string;
  callbackUrl: string;
};

const DEFAULT_BASE_URL = 'https://api.parasut.com';
const DEFAULT_CALLBACK_URL = 'urn:ietf:wg:oauth:2.0:oob';

/**
 * Returns a proxy that throws on every property access. Used to give every
 * module slot a value before `initialize()` so consumers get a clear error
 * instead of `Cannot read property 'list' of undefined`.
 */
function uninitializedProxy<T extends object>(name: string): T {
  return new Proxy({} as T, {
    get(_, prop) {
      // Allow `await` on the proxy to no-op instead of triggering the throw.
      if (prop === 'then') return undefined;
      throw new Error(
        `Cannot access ${name}.${String(prop)} before calling client.initialize(). ` +
        `Call "await client.initialize()" first.`,
      );
    },
  });
}

/**
 * Top-level client for the Paraşüt V4 API.
 *
 * Construct, then `await initialize()`. `initialize()` authenticates, fetches
 * the user profile, lists accessible companies, and wires every resource
 * module against the resolved company id.
 *
 * Endpoints follow `docs/swagger.json` (mirror of
 * https://apidocs.parasut.com/). Methods correspond to documented operations;
 * a few thin convenience helpers are noted in their JSDoc.
 */
export class ParasutClient {
  public userInfo: Record<string, unknown> = {};
  public companyList: Company[] = [];

  private readonly _options: ResolvedOptions;

  public salesOffer: SalesOfferModule = uninitializedProxy<SalesOfferModule>('salesOffer');
  public salesInvoice: SalesInvoiceModule = uninitializedProxy<SalesInvoiceModule>('salesInvoice');
  public companies: CompaniesModule = uninitializedProxy<CompaniesModule>('companies');
  public apiHome: ApiHomeModule = uninitializedProxy<ApiHomeModule>('apiHome');
  public contacts: ContactsModule = uninitializedProxy<ContactsModule>('contacts');
  public purchaseBills: PurchaseBillsModule = uninitializedProxy<PurchaseBillsModule>('purchaseBills');
  public bankFees: BankFeesModule = uninitializedProxy<BankFeesModule>('bankFees');
  public salaries: SalariesModule = uninitializedProxy<SalariesModule>('salaries');
  public taxes: TaxesModule = uninitializedProxy<TaxesModule>('taxes');
  public employees: EmployeesModule = uninitializedProxy<EmployeesModule>('employees');
  public eInvoiceInboxes: EInvoiceInboxesModule = uninitializedProxy<EInvoiceInboxesModule>('eInvoiceInboxes');
  public eArchive: EArchiveModule = uninitializedProxy<EArchiveModule>('eArchive');
  public eInvoice: EInvoiceModule = uninitializedProxy<EInvoiceModule>('eInvoice');
  public eSmm: ESmmModule = uninitializedProxy<ESmmModule>('eSmm');
  public accounts: AccountsModule = uninitializedProxy<AccountsModule>('accounts');
  public products: ProductsModule = uninitializedProxy<ProductsModule>('products');
  public itemCategories: ItemCategoriesModule = uninitializedProxy<ItemCategoriesModule>('itemCategories');
  public tags: TagsModule = uninitializedProxy<TagsModule>('tags');
  public warehouses: WarehousesModule = uninitializedProxy<WarehousesModule>('warehouses');
  public transactions: TransactionsModule = uninitializedProxy<TransactionsModule>('transactions');
  public shipmentDocuments: ShipmentDocumentsModule = uninitializedProxy<ShipmentDocumentsModule>('shipmentDocuments');
  public stockMovements: StockMovementsModule = uninitializedProxy<StockMovementsModule>('stockMovements');
  public stockUpdates: StockUpdatesModule = uninitializedProxy<StockUpdatesModule>('stockUpdates');
  public inventoryLevels: InventoryLevelsModule = uninitializedProxy<InventoryLevelsModule>('inventoryLevels');
  public trackableJobs: TrackableJobsModule = uninitializedProxy<TrackableJobsModule>('trackableJobs');
  public webhooks: WebhooksModule = uninitializedProxy<WebhooksModule>('webhooks');
  public sharings: SharingsModule = uninitializedProxy<SharingsModule>('sharings');

  constructor(options: ParasutClientOptions) {
    this._options = {
      ...options,
      callbackUrl: options.callbackUrl ?? DEFAULT_CALLBACK_URL,
      baseUrl: options.baseUrl ?? DEFAULT_BASE_URL,
      xid: options.xid ?? `parasut-client-${Math.floor(Math.random() * 1e6)}`,
    };
  }

  public get options(): ParasutClientOptions {
    return this._options;
  }

  /**
   * Inject a previously cached access token. Useful when sharing a token
   * across processes through Redis or a queue worker. The xid must already
   * be known to a `BaseModule` instance in this process.
   */
  public updateToken(token: string, expiresAt: number, xid: string | number): void {
    BaseModule.updateToken(token, expiresAt, xid);
  }

  /**
   * Authenticate, fetch user info and the user's companies, then wire every
   * resource module. If `companyId` was not provided to the constructor, the
   * first company in the list is selected.
   */
  async initialize(): Promise<void> {
    const opts = this._options;

    this.apiHome = new ApiHomeModule(this.moduleOptions(opts.companyId ?? ''));
    this.companies = new CompaniesModule(this.moduleOptions(opts.companyId ?? ''));

    const me = await this.apiHome.get();
    this.userInfo = (me.data ?? {}) as Record<string, unknown>;

    const companies = await this.companies.list();
    this.companyList = companies.data ?? [];

    if (!opts.companyId) {
      const firstId = this.companyList[0]?.id;
      if (!firstId) {
        throw new Error('No companies accessible to this user; cannot auto-select a company.');
      }
      opts.companyId = firstId;
    }

    const moduleOpts = this.moduleOptions(opts.companyId);

    this.salesOffer = new SalesOfferModule(moduleOpts);
    this.salesInvoice = new SalesInvoiceModule(moduleOpts);
    this.contacts = new ContactsModule(moduleOpts);
    this.purchaseBills = new PurchaseBillsModule(moduleOpts);
    this.bankFees = new BankFeesModule(moduleOpts);
    this.salaries = new SalariesModule(moduleOpts);
    this.taxes = new TaxesModule(moduleOpts);
    this.employees = new EmployeesModule(moduleOpts);
    this.eInvoiceInboxes = new EInvoiceInboxesModule(moduleOpts);
    this.eArchive = new EArchiveModule(moduleOpts);
    this.eInvoice = new EInvoiceModule(moduleOpts);
    this.eSmm = new ESmmModule(moduleOpts);
    this.accounts = new AccountsModule(moduleOpts);
    this.products = new ProductsModule(moduleOpts);
    this.itemCategories = new ItemCategoriesModule(moduleOpts);
    this.tags = new TagsModule(moduleOpts);
    this.warehouses = new WarehousesModule(moduleOpts);
    this.transactions = new TransactionsModule(moduleOpts);
    this.shipmentDocuments = new ShipmentDocumentsModule(moduleOpts);
    this.stockMovements = new StockMovementsModule(moduleOpts);
    this.stockUpdates = new StockUpdatesModule(moduleOpts);
    this.inventoryLevels = new InventoryLevelsModule(moduleOpts);
    this.trackableJobs = new TrackableJobsModule(moduleOpts);
    this.webhooks = new WebhooksModule(moduleOpts);
    this.sharings = new SharingsModule(moduleOpts);
  }

  private moduleOptions(companyId: string): BaseModuleOptions {
    const o = this._options;
    return {
      xid: o.xid,
      baseUrl: o.baseUrl,
      companyId,
      clientId: o.clientId,
      clientSecret: o.clientSecret,
      username: o.username,
      password: o.password,
      onTokenReceived: o.onTokenReceived,
    };
  }
}
