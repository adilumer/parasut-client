# parasut-api-client

[![npm version](https://badge.fury.io/js/parasut-api-client.svg)](https://badge.fury.io/js/parasut-api-client)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

TypeScript client for the [Paraşüt V4 API](https://apidocs.parasut.com/). Handles OAuth2 (password and refresh-token grants), automatic token refresh, the documented 10-req/10s rate limit, and JSON:API request/response shapes for the resources listed in [Modules](#modules).

Endpoints follow the bundled `docs/swagger.json` (mirror of the official spec at https://apidocs.parasut.com/).

## Install

```bash
npm install parasut-api-client
```

Requires Node.js 18 or newer (uses the platform `fetch` global; no axios).

## Quick start

```typescript
import { ParasutClient } from 'parasut-api-client';

const client = new ParasutClient({
  clientId: process.env.PARASUT_CLIENT_ID!,
  clientSecret: process.env.PARASUT_CLIENT_SECRET!,
  username: process.env.PARASUT_USERNAME!,
  password: process.env.PARASUT_PASSWORD!,
  companyId: process.env.PARASUT_COMPANY_ID, // optional: defaults to the first company
});

await client.initialize(); // authenticates, fetches /me, lists companies, wires modules

const invoices = await client.salesInvoice.list();
const contact = await client.contacts.get('123');
```

You also need `clientId` / `clientSecret` from `destek@parasut.com`; see the [Authentication](https://apidocs.parasut.com/) section of the official docs.

## Auth

OAuth2 password grant by default. On first request the client exchanges
username + password for an access token (valid 2 hours per the spec) and a
refresh token. When the access token expires the client tries `refresh_token`
first and falls back to a fresh password grant.

The token endpoint is called with `application/x-www-form-urlencoded` per the
official `curl -F` example, and every API call sends
`Accept: application/vnd.api+json` plus
`Content-Type: application/vnd.api+json` for bodies.

Rate limiting (10 requests / 10 seconds, sliding window) is enforced per `xid`
across every module attached to the same client.

### Token sharing across processes

If you run multiple workers, share the access token through Redis or a queue
to avoid each one re-authenticating.

```typescript
const client = new ParasutClient({
  xid: 'worker:invoices',
  clientId, clientSecret, username, password,
  onTokenReceived(token, expiresAt, xid) {
    redis.hSet(`parasut:${xid}`, { token, expiresAt: String(expiresAt) });
  },
});
```

Another worker can inject the cached token:

```typescript
const cached = await redis.hGetAll('parasut:worker:invoices');
client.updateToken(cached.token, Number(cached.expiresAt), 'worker:invoices');
```

## Pagination, filtering, includes

Paraşüt V4 uses JSON:API bracketed query keys: `page[number]`, `page[size]`,
`filter[<field>]`, `sort`, `include`. Pass them as nested objects — the
transport serializes them for you:

```typescript
const page = await client.contacts.list({
  page: { number: 1, size: 25 }, // -> page[number]=1&page[size]=25
  filter: { name: 'Acme' },      // -> filter[name]=Acme
  sort: '-created_at',
  include: 'contact_people',
});

// page.data — Contact[]
// page.meta — { current_page, total_pages, total_count, ... }
// page.included — related resources requested via `include`
```

`page.size` is capped at 25 on most endpoints — see the per-resource page in
the official docs if a larger size returns 422.

## Error handling

API errors throw a `ParasutApiError` carrying the parsed JSON:API error body:

```typescript
import { ParasutApiError } from 'parasut-api-client';

try {
  await client.contacts.get('does-not-exist');
} catch (err) {
  if (err instanceof ParasutApiError) {
    err.status;     // 404
    err.statusText; // "Not Found"
    err.body;       // { errors: [{ status, code, title, detail, source }] }
  }
}
```

Network failures (no `Response` returned) bubble up as plain `Error` with the
message `Request error: <cause>`.

## Modules

Methods follow the operation IDs in the V4 swagger; convenience helpers (e.g.
`accounts.getWithTransactions`, `accounts.transactions` aliases) are flagged
in their JSDoc.

| Module | Coverage |
| --- | --- |
| `salesInvoice` | CRUD, payments, archive/unarchive, cancel (DELETE), recover, convertToInvoice |
| `salesOffer` | CRUD, archive/unarchive, getDetails, updateStatus, createPdf (POST) |
| `purchaseBills` | CRUD, payments, archive/unarchive, cancel (DELETE), recover |
| `contacts` | CRUD, archive/unarchive, contact debit/credit transactions |
| `products` | CRUD |
| `accounts` | CRUD, archive/unarchive, list/get transactions, debit/credit transactions |
| `transactions` | get, delete |
| `employees` | CRUD, archive/unarchive |
| `salaries` | CRUD, archive/unarchive, payments |
| `taxes` | CRUD, archive/unarchive, payments |
| `bankFees` | get, create, update, delete, archive/unarchive, payments |
| `tags` | CRUD |
| `itemCategories` | CRUD |
| `warehouses` | CRUD |
| `shipmentDocuments` | CRUD |
| `stockMovements` | list, create |
| `stockUpdates` | create |
| `inventoryLevels` | list (per product) |
| `eInvoice` | create (async), show, showPdf |
| `eArchive` | create (async), show, showPdf |
| `eSmm` | create (async), show, showPdf |
| `eInvoiceInboxes` | list, get |
| `webhooks` | CRUD |
| `trackableJobs` | get (poll async e-document jobs) |
| `sharings` | create (send doc by email/link) |
| `companies` | list, get, update |
| `apiHome` | `GET /v4/me` |

## Examples

See [`docs/use-cases.md`](docs/use-cases.md) for end-to-end stories — invoice
creation with a brand-new contact, e-Fatura/e-Arşiv finalisation with
`trackableJobs` polling, contact lookup with includes, and shared-token setups.

### Create a sales invoice

```typescript
const invoice = await client.salesInvoice.create({
  data: {
    type: 'sales_invoices',
    attributes: {
      item_type: 'invoice',
      issue_date: '2026-01-15',
      currency: 'TRL',
    },
    relationships: {
      contact: {
        data: { id: '123', type: 'contacts' },
      },
      details: {
        data: [
          {
            type: 'sales_invoice_details',
            attributes: {
              quantity: 1,
              unit_price: 100,
              vat_rate: 18,
              description: 'Consulting',
            },
            relationships: {
              product: { data: { id: '7', type: 'products' } },
            },
          },
        ],
      },
    },
  },
});
```

### Must call initialize() first

Accessing any module before `initialize()` throws a clear error:

```typescript
const client = new ParasutClient({ /* ... */ });
client.contacts.list(); // throws: "Cannot access contacts.list before calling client.initialize()"
```

## Development

```bash
npm run build        # tsc -> dist/
npm test             # jest
npm run test:watch
npm run test:coverage
npm run lint
```

## Upgrading from v1

See [CHANGELOG.md](CHANGELOG.md) for the full list. The big ones:

- Removed methods that did not exist in the API: `salesInvoice.listLines()`, `.print()`, `.sendEmail()`, `.approve()`, `transactions.update()`, `bankFees.list()`
- `salesOffer.getPdf()` renamed to `salesOffer.createPdf()` (it is a POST)
- `salesInvoice.cancel()` is DELETE (was incorrectly PATCH)
- API errors throw `ParasutApiError` (with `.status`, `.statusText`, `.body`) instead of generic `Error`
- Must call `await client.initialize()` before using modules

## Upgrading from v2.0 to v2.1

- **Node 14/16 dropped.** v2.1 uses the platform `fetch` global; you need Node 18+.
- `axios` is no longer a dependency — remove it from your lockfile if you depended on it transitively.
- e-Makbuz endpoints moved from `/e_smm` to `/e_smms` and from `/{id}/pdf` to `/{id}.pdf`, matching the V4 swagger. Method names on `client.eSmm` are unchanged.
- New `ListParams` interface with bracketed pagination (`page: { number, size }`); the old `FilterOptions` is deprecated but still exported.

## Links

- [Paraşüt API docs](https://apidocs.parasut.com/)
- [JSON:API spec](https://jsonapi.org/format/)

## License

MIT
