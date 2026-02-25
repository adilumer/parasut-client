import { BaseModule } from './modules/base-module';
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
import { Company } from './types';

function uninitializedProxy<T extends object>(name: string): T {
  return new Proxy({} as T, {
    get(_, prop) {
      if (prop === 'then') return undefined;
      throw new Error(
        `Cannot access ${name}.${String(prop)} before calling client.initialize(). ` +
        `Call "await client.initialize()" first.`
      );
    },
  });
}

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

/**
 * Parasut API Client
 * Implements all endpoints from https://apidocs.parasut.com/#
 *
 * Usage:
 *   const client = new ParasutClient({ ... });
 *   await client.initialize();
 */
export class ParasutClient {
  public userInfo: any = {};
  public companyList: Array<Company> = [];

  private _options: ParasutClientOptions & { xid: string | number; baseUrl: string; callbackUrl: string };
  private _initialized = false;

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
      callbackUrl: options.callbackUrl || 'urn:ietf:wg:oauth:2.0:oob',
      baseUrl: options.baseUrl || 'https://api.parasut.com',
      xid: options.xid ?? `parasut-client-${Math.floor(Math.random() * 1e6)}`,
      ...options,
    };
  }

  public get options(): ParasutClientOptions { return this._options; }

  public updateToken(token: string, expiresAt: number, xid: string | number): void {
    BaseModule.updateToken(token, expiresAt, xid);
  }

  async initialize(): Promise<void> {
    const opts = this._options;

    this.apiHome = new ApiHomeModule(opts);
    this.companies = new CompaniesModule(opts);

    this.userInfo = { ...((await this.apiHome.get()).data || {}) };
    this.companyList = [...((await this.companies.list()).data || [])];

    if (!opts.companyId) {
      (opts as any).companyId = this.companyList[0]?.id;
    }

    this.salesOffer = new SalesOfferModule(opts);
    this.salesInvoice = new SalesInvoiceModule(opts);
    this.contacts = new ContactsModule(opts);
    this.purchaseBills = new PurchaseBillsModule(opts);
    this.bankFees = new BankFeesModule(opts);
    this.salaries = new SalariesModule(opts);
    this.taxes = new TaxesModule(opts);
    this.employees = new EmployeesModule(opts);
    this.eInvoiceInboxes = new EInvoiceInboxesModule(opts);
    this.eArchive = new EArchiveModule(opts);
    this.eInvoice = new EInvoiceModule(opts);
    this.eSmm = new ESmmModule(opts);
    this.accounts = new AccountsModule(opts);
    this.products = new ProductsModule(opts);
    this.itemCategories = new ItemCategoriesModule(opts);
    this.tags = new TagsModule(opts);
    this.warehouses = new WarehousesModule(opts);
    this.transactions = new TransactionsModule(opts);
    this.shipmentDocuments = new ShipmentDocumentsModule(opts);
    this.stockMovements = new StockMovementsModule(opts);
    this.stockUpdates = new StockUpdatesModule(opts);
    this.inventoryLevels = new InventoryLevelsModule(opts);
    this.trackableJobs = new TrackableJobsModule(opts);
    this.webhooks = new WebhooksModule(opts);
    this.sharings = new SharingsModule(opts);

    this._initialized = true;
  }
}
