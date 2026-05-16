/**
 * Module endpoint tests: verify every module method sends the correct HTTP
 * method to the correct URL path. We spy on `BaseModule.authorizedRequest`
 * directly so these tests only care about what each module hands to the
 * transport layer (URL, method, body shape) — auth, fetch, and error mapping
 * are exercised in `base-module.test.ts`.
 */

import { BaseModule } from '../modules/base-module';
import { ContactsModule } from '../modules/contacts';
import { SalesInvoiceModule } from '../modules/sales-invoice';
import { SalesOfferModule } from '../modules/sales-offer';
import { PurchaseBillsModule } from '../modules/purchase-bills';
import { AccountsModule } from '../modules/accounts';
import { BankFeesModule } from '../modules/bank-fees';
import { SalariesModule } from '../modules/salaries';
import { TaxesModule } from '../modules/taxes';
import { EmployeesModule } from '../modules/employees';
import { ProductsModule } from '../modules/products';
import { TagsModule } from '../modules/tags';
import { ItemCategoriesModule } from '../modules/item-categories';
import { WarehousesModule } from '../modules/warehouses';
import { TransactionsModule } from '../modules/transactions';
import { ShipmentDocumentsModule } from '../modules/shipment-documents';
import { StockMovementsModule } from '../modules/stock-movements';
import { StockUpdatesModule } from '../modules/stock-updates';
import { InventoryLevelsModule } from '../modules/inventory-levels';
import { TrackableJobsModule } from '../modules/trackable-jobs';
import { WebhooksModule } from '../modules/webhooks';
import { SharingsModule } from '../modules/sharings';
import { EInvoiceModule } from '../modules/e-invoice';
import { EArchiveModule } from '../modules/e-archive';
import { ESmmModule } from '../modules/e-smm';
import { EInvoiceInboxesModule } from '../modules/e-invoice-inboxes';
import { CompaniesModule } from '../modules/companies';

const COMPANY = '12345';

let authReqSpy: jest.SpyInstance;

function makeModule<T extends BaseModule>(
  Ctor: new (opts: import('../modules/base-module').BaseModuleOptions) => T,
): T {
  return new Ctor({
    xid: `test-${Math.random()}`,
    companyId: COMPANY,
    clientId: 'cid',
    clientSecret: 'csec',
    username: 'u@test.com',
    password: 'pw',
  });
}

beforeEach(() => {
  authReqSpy = jest
    .spyOn(BaseModule.prototype as any, 'authorizedRequest')
    .mockResolvedValue({ data: [] });
});

afterEach(() => {
  authReqSpy.mockRestore();
});

function expectCall(method: string, urlPattern: string | RegExp) {
  const call = authReqSpy.mock.calls[authReqSpy.mock.calls.length - 1][0];
  expect(call.method).toBe(method);
  if (typeof urlPattern === 'string') {
    expect(call.url).toBe(urlPattern);
  } else {
    expect(call.url).toMatch(urlPattern);
  }
}

// ─── Contacts ────────────────────────────────────────────────────────
describe('ContactsModule', () => {
  let mod: ContactsModule;
  beforeEach(() => { mod = makeModule(ContactsModule); });

  it('list -> GET /contacts', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/contacts`);
  });

  it('get -> GET /contacts/{id}', async () => {
    await mod.get('42');
    expectCall('get', `/v4/${COMPANY}/contacts/42`);
  });

  it('create -> POST /contacts', async () => {
    await mod.create({ data: {} });
    expectCall('post', `/v4/${COMPANY}/contacts`);
  });

  it('update -> PUT /contacts/{id}', async () => {
    await mod.update('42', { data: {} });
    expectCall('put', `/v4/${COMPANY}/contacts/42`);
  });

  it('delete -> DELETE /contacts/{id}', async () => {
    await mod.delete('42');
    expectCall('delete', `/v4/${COMPANY}/contacts/42`);
  });

  it('archive -> PATCH /contacts/{id}/archive', async () => {
    await mod.archive('42');
    expectCall('patch', `/v4/${COMPANY}/contacts/42/archive`);
  });

  it('unarchive -> PATCH /contacts/{id}/unarchive', async () => {
    await mod.unarchive('42');
    expectCall('patch', `/v4/${COMPANY}/contacts/42/unarchive`);
  });

  it('createDebitTransaction -> POST /contacts/{id}/contact_debit_transactions', async () => {
    await mod.createDebitTransaction('42', {});
    expectCall('post', `/v4/${COMPANY}/contacts/42/contact_debit_transactions`);
  });

  it('createCreditTransaction -> POST /contacts/{id}/contact_credit_transactions', async () => {
    await mod.createCreditTransaction('42', {});
    expectCall('post', `/v4/${COMPANY}/contacts/42/contact_credit_transactions`);
  });
});

// ─── Sales Invoices ──────────────────────────────────────────────────
describe('SalesInvoiceModule', () => {
  let mod: SalesInvoiceModule;
  beforeEach(() => { mod = makeModule(SalesInvoiceModule); });

  it('list -> GET /sales_invoices', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/sales_invoices`);
  });

  it('get -> GET /sales_invoices/{id}', async () => {
    await mod.get('10');
    expectCall('get', `/v4/${COMPANY}/sales_invoices/10`);
  });

  it('create -> POST /sales_invoices', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/sales_invoices`);
  });

  it('update -> PUT /sales_invoices/{id}', async () => {
    await mod.update('10', {});
    expectCall('put', `/v4/${COMPANY}/sales_invoices/10`);
  });

  it('delete -> DELETE /sales_invoices/{id}', async () => {
    await mod.delete('10');
    expectCall('delete', `/v4/${COMPANY}/sales_invoices/10`);
  });

  it('cancel -> DELETE /sales_invoices/{id}/cancel', async () => {
    await mod.cancel('10');
    expectCall('delete', `/v4/${COMPANY}/sales_invoices/10/cancel`);
  });

  it('archive -> PATCH /sales_invoices/{id}/archive', async () => {
    await mod.archive('10');
    expectCall('patch', `/v4/${COMPANY}/sales_invoices/10/archive`);
  });

  it('unarchive -> PATCH /sales_invoices/{id}/unarchive', async () => {
    await mod.unarchive('10');
    expectCall('patch', `/v4/${COMPANY}/sales_invoices/10/unarchive`);
  });

  it('createPayment -> POST /sales_invoices/{id}/payments', async () => {
    await mod.createPayment('10', {});
    expectCall('post', `/v4/${COMPANY}/sales_invoices/10/payments`);
  });

  it('recover -> PATCH /sales_invoices/{id}/recover', async () => {
    await mod.recover('10');
    expectCall('patch', `/v4/${COMPANY}/sales_invoices/10/recover`);
  });

  it('convertToInvoice -> PATCH /sales_invoices/{id}/convert_to_invoice', async () => {
    await mod.convertToInvoice('10');
    expectCall('patch', `/v4/${COMPANY}/sales_invoices/10/convert_to_invoice`);
  });
});

// ─── Sales Offers ────────────────────────────────────────────────────
describe('SalesOfferModule', () => {
  let mod: SalesOfferModule;
  beforeEach(() => { mod = makeModule(SalesOfferModule); });

  it('list -> GET /sales_offers', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/sales_offers`);
  });

  it('get -> GET /sales_offers/{id}', async () => {
    await mod.get('5');
    expectCall('get', `/v4/${COMPANY}/sales_offers/5`);
  });

  it('create -> POST /sales_offers', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/sales_offers`);
  });

  it('update -> PUT /sales_offers/{id}', async () => {
    await mod.update('5', {});
    expectCall('put', `/v4/${COMPANY}/sales_offers/5`);
  });

  it('delete -> DELETE /sales_offers/{id}', async () => {
    await mod.delete('5');
    expectCall('delete', `/v4/${COMPANY}/sales_offers/5`);
  });

  it('createPdf -> POST /sales_offers/{id}/pdf', async () => {
    await mod.createPdf('5');
    expectCall('post', `/v4/${COMPANY}/sales_offers/5/pdf`);
  });

  it('archive -> PATCH /sales_offers/{id}/archive', async () => {
    await mod.archive('5');
    expectCall('patch', `/v4/${COMPANY}/sales_offers/5/archive`);
  });

  it('unarchive -> PATCH /sales_offers/{id}/unarchive', async () => {
    await mod.unarchive('5');
    expectCall('patch', `/v4/${COMPANY}/sales_offers/5/unarchive`);
  });

  it('getDetails -> GET /sales_offers/{id}/details', async () => {
    await mod.getDetails('5');
    expectCall('get', `/v4/${COMPANY}/sales_offers/5/details`);
  });

  it('updateStatus -> PATCH /sales_offers/{id}/update_status', async () => {
    await mod.updateStatus('5', {});
    expectCall('patch', `/v4/${COMPANY}/sales_offers/5/update_status`);
  });
});

// ─── Purchase Bills ──────────────────────────────────────────────────
describe('PurchaseBillsModule', () => {
  let mod: PurchaseBillsModule;
  beforeEach(() => { mod = makeModule(PurchaseBillsModule); });

  it('list -> GET /purchase_bills', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/purchase_bills`);
  });

  it('get -> GET /purchase_bills/{id}', async () => {
    await mod.get('7');
    expectCall('get', `/v4/${COMPANY}/purchase_bills/7`);
  });

  it('create -> POST /purchase_bills', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/purchase_bills`);
  });

  it('update -> PUT /purchase_bills/{id}', async () => {
    await mod.update('7', {});
    expectCall('put', `/v4/${COMPANY}/purchase_bills/7`);
  });

  it('delete -> DELETE /purchase_bills/{id}', async () => {
    await mod.delete('7');
    expectCall('delete', `/v4/${COMPANY}/purchase_bills/7`);
  });

  it('archive -> PATCH /purchase_bills/{id}/archive', async () => {
    await mod.archive('7');
    expectCall('patch', `/v4/${COMPANY}/purchase_bills/7/archive`);
  });

  it('unarchive -> PATCH /purchase_bills/{id}/unarchive', async () => {
    await mod.unarchive('7');
    expectCall('patch', `/v4/${COMPANY}/purchase_bills/7/unarchive`);
  });

  it('createPayment -> POST /purchase_bills/{id}/payments', async () => {
    await mod.createPayment('7', {});
    expectCall('post', `/v4/${COMPANY}/purchase_bills/7/payments`);
  });

  it('cancel -> DELETE /purchase_bills/{id}/cancel', async () => {
    await mod.cancel('7');
    expectCall('delete', `/v4/${COMPANY}/purchase_bills/7/cancel`);
  });

  it('recover -> PATCH /purchase_bills/{id}/recover', async () => {
    await mod.recover('7');
    expectCall('patch', `/v4/${COMPANY}/purchase_bills/7/recover`);
  });
});

// ─── Accounts ────────────────────────────────────────────────────────
describe('AccountsModule', () => {
  let mod: AccountsModule;
  beforeEach(() => { mod = makeModule(AccountsModule); });

  it('list -> GET /accounts', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/accounts`);
  });

  it('get -> GET /accounts/{id}', async () => {
    await mod.get('3');
    expectCall('get', `/v4/${COMPANY}/accounts/3`);
  });

  it('create -> POST /accounts', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/accounts`);
  });

  it('update -> PUT /accounts/{id}', async () => {
    await mod.update('3', {});
    expectCall('put', `/v4/${COMPANY}/accounts/3`);
  });

  it('delete -> DELETE /accounts/{id}', async () => {
    await mod.delete('3');
    expectCall('delete', `/v4/${COMPANY}/accounts/3`);
  });

  it('archive -> PATCH /accounts/{id}/archive', async () => {
    await mod.archive('3');
    expectCall('patch', `/v4/${COMPANY}/accounts/3/archive`);
  });

  it('unarchive -> PATCH /accounts/{id}/unarchive', async () => {
    await mod.unarchive('3');
    expectCall('patch', `/v4/${COMPANY}/accounts/3/unarchive`);
  });

  it('listTransactions -> GET /accounts/{id}/transactions', async () => {
    await mod.listTransactions('3');
    expectCall('get', `/v4/${COMPANY}/accounts/3/transactions`);
  });

  it('getTransaction -> GET /accounts/{id}/transactions/{tid}', async () => {
    await mod.getTransaction('3', '99');
    expectCall('get', `/v4/${COMPANY}/accounts/3/transactions/99`);
  });

  it('createDebitTransaction -> POST /accounts/{id}/debit_transactions', async () => {
    await mod.createDebitTransaction('3', {});
    expectCall('post', `/v4/${COMPANY}/accounts/3/debit_transactions`);
  });

  it('createCreditTransaction -> POST /accounts/{id}/credit_transactions', async () => {
    await mod.createCreditTransaction('3', {});
    expectCall('post', `/v4/${COMPANY}/accounts/3/credit_transactions`);
  });

  it('getWithTransactions calls both get and listTransactions', async () => {
    const getSpy = jest.spyOn(mod, 'get').mockResolvedValue({ data: {} as any });
    const listTxSpy = jest.spyOn(mod, 'listTransactions').mockResolvedValue({ data: [] });

    const result = await mod.getWithTransactions('3');

    expect(getSpy).toHaveBeenCalledWith('3', {});
    expect(listTxSpy).toHaveBeenCalledWith('3', {});
    expect(result).toHaveProperty('account');
    expect(result).toHaveProperty('transactions');
  });

  it('deprecated transactions() delegates to listTransactions()', async () => {
    const spy = jest.spyOn(mod, 'listTransactions').mockResolvedValue({ data: [] });
    await mod.transactions('3');
    expect(spy).toHaveBeenCalledWith('3', {});
  });

  it('deprecated showTransaction() delegates to getTransaction()', async () => {
    const spy = jest.spyOn(mod, 'getTransaction').mockResolvedValue({ data: {} as any });
    await mod.showTransaction('3', '99');
    expect(spy).toHaveBeenCalledWith('3', '99', {});
  });
});

// ─── Bank Fees ───────────────────────────────────────────────────────
describe('BankFeesModule', () => {
  let mod: BankFeesModule;
  beforeEach(() => { mod = makeModule(BankFeesModule); });

  it('get -> GET /bank_fees/{id}', async () => {
    await mod.get('1');
    expectCall('get', `/v4/${COMPANY}/bank_fees/1`);
  });

  it('create -> POST /bank_fees', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/bank_fees`);
  });

  it('update -> PUT /bank_fees/{id}', async () => {
    await mod.update('1', {});
    expectCall('put', `/v4/${COMPANY}/bank_fees/1`);
  });

  it('delete -> DELETE /bank_fees/{id}', async () => {
    await mod.delete('1');
    expectCall('delete', `/v4/${COMPANY}/bank_fees/1`);
  });

  it('archive -> PATCH /bank_fees/{id}/archive', async () => {
    await mod.archive('1');
    expectCall('patch', `/v4/${COMPANY}/bank_fees/1/archive`);
  });

  it('unarchive -> PATCH /bank_fees/{id}/unarchive', async () => {
    await mod.unarchive('1');
    expectCall('patch', `/v4/${COMPANY}/bank_fees/1/unarchive`);
  });

  it('createPayment -> POST /bank_fees/{id}/payments', async () => {
    await mod.createPayment('1', {});
    expectCall('post', `/v4/${COMPANY}/bank_fees/1/payments`);
  });
});

// ─── Salaries ────────────────────────────────────────────────────────
describe('SalariesModule', () => {
  let mod: SalariesModule;
  beforeEach(() => { mod = makeModule(SalariesModule); });

  it('list -> GET /salaries', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/salaries`);
  });

  it('get -> GET /salaries/{id}', async () => {
    await mod.get('2');
    expectCall('get', `/v4/${COMPANY}/salaries/2`);
  });

  it('create -> POST /salaries', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/salaries`);
  });

  it('archive -> PATCH /salaries/{id}/archive', async () => {
    await mod.archive('2');
    expectCall('patch', `/v4/${COMPANY}/salaries/2/archive`);
  });

  it('createPayment -> POST /salaries/{id}/payments', async () => {
    await mod.createPayment('2', {});
    expectCall('post', `/v4/${COMPANY}/salaries/2/payments`);
  });
});

// ─── Taxes ───────────────────────────────────────────────────────────
describe('TaxesModule', () => {
  let mod: TaxesModule;
  beforeEach(() => { mod = makeModule(TaxesModule); });

  it('list -> GET /taxes', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/taxes`);
  });

  it('get -> GET /taxes/{id}', async () => {
    await mod.get('8');
    expectCall('get', `/v4/${COMPANY}/taxes/8`);
  });

  it('create -> POST /taxes', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/taxes`);
  });

  it('archive -> PATCH /taxes/{id}/archive', async () => {
    await mod.archive('8');
    expectCall('patch', `/v4/${COMPANY}/taxes/8/archive`);
  });

  it('createPayment -> POST /taxes/{id}/payments', async () => {
    await mod.createPayment('8', {});
    expectCall('post', `/v4/${COMPANY}/taxes/8/payments`);
  });
});

// ─── Employees ───────────────────────────────────────────────────────
describe('EmployeesModule', () => {
  let mod: EmployeesModule;
  beforeEach(() => { mod = makeModule(EmployeesModule); });

  it('list -> GET /employees', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/employees`);
  });

  it('get -> GET /employees/{id}', async () => {
    await mod.get('4');
    expectCall('get', `/v4/${COMPANY}/employees/4`);
  });

  it('create -> POST /employees', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/employees`);
  });

  it('update -> PUT /employees/{id}', async () => {
    await mod.update('4', {});
    expectCall('put', `/v4/${COMPANY}/employees/4`);
  });

  it('delete -> DELETE /employees/{id}', async () => {
    await mod.delete('4');
    expectCall('delete', `/v4/${COMPANY}/employees/4`);
  });

  it('archive -> PATCH /employees/{id}/archive', async () => {
    await mod.archive('4');
    expectCall('patch', `/v4/${COMPANY}/employees/4/archive`);
  });

  it('unarchive -> PATCH /employees/{id}/unarchive', async () => {
    await mod.unarchive('4');
    expectCall('patch', `/v4/${COMPANY}/employees/4/unarchive`);
  });
});

// ─── Products ────────────────────────────────────────────────────────
describe('ProductsModule', () => {
  let mod: ProductsModule;
  beforeEach(() => { mod = makeModule(ProductsModule); });

  it('list -> GET /products', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/products`);
  });

  it('get -> GET /products/{id}', async () => {
    await mod.get('6');
    expectCall('get', `/v4/${COMPANY}/products/6`);
  });

  it('create -> POST /products', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/products`);
  });

  it('update -> PUT /products/{id}', async () => {
    await mod.update('6', {});
    expectCall('put', `/v4/${COMPANY}/products/6`);
  });

  it('delete -> DELETE /products/{id}', async () => {
    await mod.delete('6');
    expectCall('delete', `/v4/${COMPANY}/products/6`);
  });
});

// ─── Tags ────────────────────────────────────────────────────────────
describe('TagsModule', () => {
  let mod: TagsModule;
  beforeEach(() => { mod = makeModule(TagsModule); });

  it('list -> GET /tags', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/tags`);
  });

  it('get -> GET /tags/{id}', async () => {
    await mod.get('11');
    expectCall('get', `/v4/${COMPANY}/tags/11`);
  });

  it('create -> POST /tags', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/tags`);
  });

  it('update -> PUT /tags/{id}', async () => {
    await mod.update('11', {});
    expectCall('put', `/v4/${COMPANY}/tags/11`);
  });

  it('delete -> DELETE /tags/{id}', async () => {
    await mod.delete('11');
    expectCall('delete', `/v4/${COMPANY}/tags/11`);
  });
});

// ─── Item Categories ─────────────────────────────────────────────────
describe('ItemCategoriesModule', () => {
  let mod: ItemCategoriesModule;
  beforeEach(() => { mod = makeModule(ItemCategoriesModule); });

  it('list -> GET /item_categories', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/item_categories`);
  });

  it('get -> GET /item_categories/{id}', async () => {
    await mod.get('20');
    expectCall('get', `/v4/${COMPANY}/item_categories/20`);
  });

  it('create -> POST /item_categories', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/item_categories`);
  });

  it('update -> PUT /item_categories/{id}', async () => {
    await mod.update('20', {});
    expectCall('put', `/v4/${COMPANY}/item_categories/20`);
  });

  it('delete -> DELETE /item_categories/{id}', async () => {
    await mod.delete('20');
    expectCall('delete', `/v4/${COMPANY}/item_categories/20`);
  });
});

// ─── Warehouses ──────────────────────────────────────────────────────
describe('WarehousesModule', () => {
  let mod: WarehousesModule;
  beforeEach(() => { mod = makeModule(WarehousesModule); });

  it('list -> GET /warehouses', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/warehouses`);
  });

  it('get -> GET /warehouses/{id}', async () => {
    await mod.get('30');
    expectCall('get', `/v4/${COMPANY}/warehouses/30`);
  });

  it('create -> POST /warehouses', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/warehouses`);
  });

  it('update -> PUT /warehouses/{id}', async () => {
    await mod.update('30', {});
    expectCall('put', `/v4/${COMPANY}/warehouses/30`);
  });

  it('delete -> DELETE /warehouses/{id}', async () => {
    await mod.delete('30');
    expectCall('delete', `/v4/${COMPANY}/warehouses/30`);
  });
});

// ─── Transactions ────────────────────────────────────────────────────
describe('TransactionsModule', () => {
  let mod: TransactionsModule;
  beforeEach(() => { mod = makeModule(TransactionsModule); });

  it('get -> GET /transactions/{id}', async () => {
    await mod.get('50');
    expectCall('get', `/v4/${COMPANY}/transactions/50`);
  });

  it('delete -> DELETE /transactions/{id}', async () => {
    await mod.delete('50');
    expectCall('delete', `/v4/${COMPANY}/transactions/50`);
  });

  it('does NOT have an update method', () => {
    expect((mod as any).update).toBeUndefined();
  });
});

// ─── Shipment Documents ─────────────────────────────────────────────
describe('ShipmentDocumentsModule', () => {
  let mod: ShipmentDocumentsModule;
  beforeEach(() => { mod = makeModule(ShipmentDocumentsModule); });

  it('list -> GET /shipment_documents', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/shipment_documents`);
  });

  it('get -> GET /shipment_documents/{id}', async () => {
    await mod.get('60');
    expectCall('get', `/v4/${COMPANY}/shipment_documents/60`);
  });

  it('create -> POST /shipment_documents', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/shipment_documents`);
  });

  it('update -> PUT /shipment_documents/{id}', async () => {
    await mod.update('60', {});
    expectCall('put', `/v4/${COMPANY}/shipment_documents/60`);
  });

  it('delete -> DELETE /shipment_documents/{id}', async () => {
    await mod.delete('60');
    expectCall('delete', `/v4/${COMPANY}/shipment_documents/60`);
  });
});

// ─── Stock Movements ─────────────────────────────────────────────────
describe('StockMovementsModule', () => {
  let mod: StockMovementsModule;
  beforeEach(() => { mod = makeModule(StockMovementsModule); });

  it('list -> GET /stock_movements', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/stock_movements`);
  });

  it('create -> POST /stock_movements', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/stock_movements`);
  });
});

// ─── Stock Updates ───────────────────────────────────────────────────
describe('StockUpdatesModule', () => {
  let mod: StockUpdatesModule;
  beforeEach(() => { mod = makeModule(StockUpdatesModule); });

  it('create -> POST /stock_updates', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/stock_updates`);
  });
});

// ─── Inventory Levels ────────────────────────────────────────────────
describe('InventoryLevelsModule', () => {
  let mod: InventoryLevelsModule;
  beforeEach(() => { mod = makeModule(InventoryLevelsModule); });

  it('list -> GET /product/{product_id}/inventory_levels (singular product)', async () => {
    await mod.list('55');
    expectCall('get', `/v4/${COMPANY}/product/55/inventory_levels`);
  });
});

// ─── Trackable Jobs ──────────────────────────────────────────────────
describe('TrackableJobsModule', () => {
  let mod: TrackableJobsModule;
  beforeEach(() => { mod = makeModule(TrackableJobsModule); });

  it('get -> GET /trackable_jobs/{id}', async () => {
    await mod.get('70');
    expectCall('get', `/v4/${COMPANY}/trackable_jobs/70`);
  });
});

// ─── Webhooks ────────────────────────────────────────────────────────
describe('WebhooksModule', () => {
  let mod: WebhooksModule;
  beforeEach(() => { mod = makeModule(WebhooksModule); });

  it('list -> GET /webhooks', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/webhooks`);
  });

  it('get -> GET /webhooks/{id}', async () => {
    await mod.get('80');
    expectCall('get', `/v4/${COMPANY}/webhooks/80`);
  });

  it('create -> POST /webhooks', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/webhooks`);
  });

  it('update -> PUT /webhooks/{id}', async () => {
    await mod.update('80', {});
    expectCall('put', `/v4/${COMPANY}/webhooks/80`);
  });

  it('delete -> DELETE /webhooks/{id}', async () => {
    await mod.delete('80');
    expectCall('delete', `/v4/${COMPANY}/webhooks/80`);
  });
});

// ─── Sharings ────────────────────────────────────────────────────────
describe('SharingsModule', () => {
  let mod: SharingsModule;
  beforeEach(() => { mod = makeModule(SharingsModule); });

  it('create -> POST /sharings', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/sharings`);
  });
});

// ─── E-Invoice ───────────────────────────────────────────────────────
describe('EInvoiceModule', () => {
  let mod: EInvoiceModule;
  beforeEach(() => { mod = makeModule(EInvoiceModule); });

  it('create -> POST /e_invoices', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/e_invoices`);
  });

  it('show -> GET /e_invoices/{id}', async () => {
    await mod.show('90');
    expectCall('get', `/v4/${COMPANY}/e_invoices/90`);
  });

  it('showPdf -> GET /e_invoices/{id}/pdf', async () => {
    await mod.showPdf('90');
    expectCall('get', `/v4/${COMPANY}/e_invoices/90/pdf`);
  });
});

// ─── E-Archive ───────────────────────────────────────────────────────
describe('EArchiveModule', () => {
  let mod: EArchiveModule;
  beforeEach(() => { mod = makeModule(EArchiveModule); });

  it('create -> POST /e_archives', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/e_archives`);
  });

  it('show -> GET /e_archives/{id}', async () => {
    await mod.show('91');
    expectCall('get', `/v4/${COMPANY}/e_archives/91`);
  });

  it('showPdf -> GET /e_archives/{id}/pdf', async () => {
    await mod.showPdf('91');
    expectCall('get', `/v4/${COMPANY}/e_archives/91/pdf`);
  });
});

// ─── E-SMM (e-Makbuz) ────────────────────────────────────────────────
describe('ESmmModule', () => {
  let mod: ESmmModule;
  beforeEach(() => { mod = makeModule(ESmmModule); });

  // Path conformance: V4 swagger uses the plural `e_smms` segment and
  // `{id}.pdf` (not `{id}/pdf`). See `docs/swagger.json` paths
  // `/{company_id}/e_smms`, `/{company_id}/e_smms/{id}`,
  // `/{company_id}/e_smms/{id}.pdf`.

  it('create -> POST /e_smms', async () => {
    await mod.create({});
    expectCall('post', `/v4/${COMPANY}/e_smms`);
  });

  it('show -> GET /e_smms/{id}', async () => {
    await mod.show('92');
    expectCall('get', `/v4/${COMPANY}/e_smms/92`);
  });

  it('showPdf -> GET /e_smms/{id}.pdf', async () => {
    await mod.showPdf('92');
    expectCall('get', `/v4/${COMPANY}/e_smms/92.pdf`);
  });
});

// ─── E-Invoice Inboxes ──────────────────────────────────────────────
describe('EInvoiceInboxesModule', () => {
  let mod: EInvoiceInboxesModule;
  beforeEach(() => { mod = makeModule(EInvoiceInboxesModule); });

  it('list -> GET /e_invoice_inboxes', async () => {
    await mod.list();
    expectCall('get', `/v4/${COMPANY}/e_invoice_inboxes`);
  });

  it('get -> GET /e_invoice_inboxes/{id}', async () => {
    await mod.get('93');
    expectCall('get', `/v4/${COMPANY}/e_invoice_inboxes/93`);
  });
});

// ─── Companies ───────────────────────────────────────────────────────
describe('CompaniesModule', () => {
  let mod: CompaniesModule;
  beforeEach(() => { mod = makeModule(CompaniesModule); });

  it('list -> GET /companies', async () => {
    await mod.list();
    expectCall('get', `/v4/companies`);
  });

  it('get -> GET /companies/{id}', async () => {
    await mod.get();
    expectCall('get', `/v4/companies/${COMPANY}`);
  });

  it('update -> PUT /companies/{id}', async () => {
    await mod.update({});
    expectCall('put', `/v4/companies/${COMPANY}`);
  });
});
