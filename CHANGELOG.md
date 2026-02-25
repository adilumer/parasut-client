# Changelog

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
- 168 unit tests (auth flows, rate limiting, every module method, error handling)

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
