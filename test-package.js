#!/usr/bin/env node

/**
 * Post-build smoke test: imports the compiled package, constructs a client
 * with placeholder credentials, and asserts that every public module slot is
 * present. No network calls are made. Exits non-zero on any failure.
 */

const { ParasutClient } = require('./dist');

const expectedModules = [
  'apiHome', 'companies', 'contacts', 'salesInvoice', 'salesOffer',
  'purchaseBills', 'bankFees', 'salaries', 'taxes', 'employees',
  'eInvoiceInboxes', 'eArchive', 'eInvoice', 'eSmm',
  'accounts', 'products', 'itemCategories', 'tags', 'warehouses',
  'transactions', 'shipmentDocuments', 'stockMovements', 'stockUpdates',
  'inventoryLevels', 'trackableJobs', 'webhooks', 'sharings',
];

try {
  const client = new ParasutClient({
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    username: 'test@example.com',
    password: 'test-password',
    companyId: 'test-company-id',
  });

  const missing = expectedModules.filter((name) => !(name in client));
  if (missing.length > 0) {
    throw new Error(`missing module slots: ${missing.join(', ')}`);
  }

  console.log(`smoke: ok (${expectedModules.length} module slots present)`);
} catch (error) {
  console.error('smoke: FAIL', error && error.message ? error.message : error);
  process.exit(1);
}
