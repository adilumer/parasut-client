# Changelog

## [2.1.0] - 2026-05-17

### Breaking

- **Node 14/16 dropped.** Engine raised to `>=18.0.0`; the client now uses the platform `fetch` global.
- `axios` removed as a runtime dependency. The package has zero runtime dependencies.
- `eSmm` paths corrected to match the V4 swagger:
  - `POST /v4/{company_id}/e_smm` → `POST /v4/{company_id}/e_smms`
  - `GET /v4/{company_id}/e_smm/{id}` → `GET /v4/{company_id}/e_smms/{id}`
  - `GET /v4/{company_id}/e_smm/{id}/pdf` → `GET /v4/{company_id}/e_smms/{id}.pdf`
- `ESMM.type` literal changed from `'e_smm'` to `'e_smms'`. Active e-document references on `SalesInvoice` updated accordingly.
- OAuth token requests now post `application/x-www-form-urlencoded` (matching the documented `curl -F` flow) instead of JSON.
- `BaseModule` constructors take a typed `BaseModuleOptions` instead of `any`.

### Added

- `ListParams` type for JSON:API bracketed pagination (`page: { number, size }`, `filter: { ... }`).
- `JsonApiDocument`, `JsonApiResourceIdentifier` helper types.
- `docs/use-cases.md` with end-to-end scenarios (multi-company selection, invoice creation, e-document finalisation, token caching, error handling).
- e-document PDF helpers (`eInvoice.showPdf`, `eArchive.showPdf`, `eSmm.showPdf`) now return `ArrayBuffer | undefined`; `undefined` signals the documented 204 "PDF not ready yet, poll again" state.

### Deprecated

- `FilterOptions` (use `ListParams`).

### Fixed

- `apiHome.get()` now goes through `authorizedRequest()` so `/v4/me` shares the same rate limiter and error mapping as every other endpoint.
- Misleading "implements all endpoints" / "168 unit tests" claims removed from README and JSDoc.
- README example `client.contacts.show('123')` corrected to `client.contacts.get('123')` (the method is `get`, not `show`).

## [2.0.0] - 2026-02-25

### Breaking

- Removed methods that weren't in the Parasut API spec (ghost endpoints):
  - `salesInvoice.listLines()`, `.print()`, `.sendEmail()`, `.approve()`
  - `transactions.update()`
  - `bankFees.list()`
- `salesOffer.getPdf()` → `salesOffer.createPdf()` (it's actually a POST)
- `salesInvoice.cancel()` now uses DELETE instead of PATCH (matching the API)
- API errors throw `ParasutApiError` (with `.status`, `.statusText`, `.body`) instead of generic `Error`
- Accessing modules before `client.initialize()` throws a descriptive error

### Added

- Refresh token support — tries `refresh_token` grant first, falls back to password
- Sliding-window rate limiter (10 req / 10s, matching the API's documented limit)
- `sharings` module — `POST /v4/{company_id}/sharings`
- Missing endpoints:
  - `contacts.createDebitTransaction()`, `contacts.createCreditTransaction()`
  - `purchaseBills.createPayment()`, `.cancel()`, `.recover()`
  - `bankFees.createPayment()`
  - `salaries.createPayment()`
  - `taxes.createPayment()`
- All module methods now return typed `Promise<ApiResponse<T>>` / `Promise<ApiListResponse<T>>`
- New types: `ParasutApiError`, `BankFee`, `Tax`, `EInvoiceInbox`
- Unit tests covering auth flows, rate limiting, every module's URL/method shape, and error handling

### Fixed

- Removed `console.log` that was leaking bearer tokens to stdout
- HTTP methods now match the actual API spec
- Client no longer double-initializes modules (replaced with uninitialized proxy pattern)

### Changed

- Moved swagger reference from `refrence/` → `docs/` (typo fix)
- Removed deprecated `@types/axios` dep (axios v1+ ships its own types)

## [1.0.2] - 2025-07-11

### Fixed

- `AxiosInstance` type usage updated for Axios v1+ compatibility.

## [1.0.1] - 2025-07-10

Initial release.

- OAuth2 password grant auth with automatic token management
- Modules for all Parasut API v4 endpoints (companies, contacts, products, invoices, purchase bills, accounts, transactions, stock, shipments, e-invoice/e-archive/e-smm, employees, salaries, taxes, bank fees, tags, webhooks, trackable jobs)
- Full TypeScript types
- Pagination, filtering, sorting, resource includes
- JSON:API compliant request/response handling
