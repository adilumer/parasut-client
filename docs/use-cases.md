# Use Cases

End-to-end stories using `parasut-api-client`. Each runs against the live
Paraşüt V4 API; all of them assume you have a `client` you have already
`await client.initialize()`-d.

```typescript
import { ParasutClient, ParasutApiError } from 'parasut-api-client';

const client = new ParasutClient({
  clientId: process.env.PARASUT_CLIENT_ID!,
  clientSecret: process.env.PARASUT_CLIENT_SECRET!,
  username: process.env.PARASUT_USERNAME!,
  password: process.env.PARASUT_PASSWORD!,
  companyId: process.env.PARASUT_COMPANY_ID, // optional
});

await client.initialize();
```

---

## 1. Picking a company when the user belongs to several

`initialize()` populates `client.companyList` from `GET /v4/companies` and, if
no `companyId` was passed to the constructor, auto-selects the first one. For
multi-tenant apps, present the list to the user and reconstruct the client
once they pick:

```typescript
const probe = new ParasutClient({
  clientId, clientSecret, username, password,
});
await probe.initialize();

const choices = probe.companyList.map((c) => ({
  id: c.id,
  name: c.attributes.name,
  taxNumber: c.attributes.tax_number,
}));

// Ask the user which one to operate on, then build the real client:
const companyId = await askUser(choices);

const client = new ParasutClient({
  clientId, clientSecret, username, password,
  companyId,
  xid: `app:${userId}:${companyId}`, // see story 4
});
await client.initialize();
```

The `xid` keys the OAuth credential cache and rate limiter. Use one xid per
(user, company) pair so a user switching companies does not share an access
token across tenants.

---

## 2. Creating a sales invoice for a brand-new contact

Per the [Paraşüt invoice creation guide](https://apidocs.parasut.com/#section/SIK-KULLANILAN-ISLEMLER/Satis-Faturasi-Olusturma),
you need a contact id and at least one product id before you can create the
invoice itself.

```typescript
const contact = await client.contacts.create({
  data: {
    type: 'contacts',
    attributes: {
      name: 'Acme A.Ş.',
      contact_type: 'company',
      tax_number: '1234567890',
      tax_office: 'Beşiktaş',
      city: 'İstanbul',
      email: 'invoices@acme.example',
      customer: true,
      supplier: false,
    },
  },
});

const product = await client.products.create({
  data: {
    type: 'products',
    attributes: {
      name: 'Senior consulting hour',
      list_price: 1500,
      currency: 'TRL',
      vat_rate: 18,
      unit: 'hour',
      inventory_tracking: false,
    },
  },
});

const invoice = await client.salesInvoice.create({
  data: {
    type: 'sales_invoices',
    attributes: {
      item_type: 'invoice',
      issue_date: '2026-01-15',
      due_date: '2026-01-30',
      currency: 'TRL',
      description: 'January retainer',
    },
    relationships: {
      contact: { data: { id: contact.data.id, type: 'contacts' } },
      details: {
        data: [
          {
            type: 'sales_invoice_details',
            attributes: {
              quantity: 10,
              unit_price: 1500,
              vat_rate: 18,
              description: 'Senior consulting · 10 hours',
            },
            relationships: {
              product: { data: { id: product.data.id, type: 'products' } },
            },
          },
        ],
      },
    },
  },
});

console.log('invoice id', invoice.data.id);
```

To record a payment against it:

```typescript
await client.salesInvoice.createPayment(invoice.data.id, {
  data: {
    type: 'payments',
    attributes: { amount: 17_700, date: '2026-01-30', description: 'Wire transfer' },
    relationships: { account: { data: { id: '99', type: 'accounts' } } },
  },
});
```

---

## 3. Finalising an invoice as e-Fatura or e-Arşiv (with `trackableJobs`)

e-Fatura, e-Arşiv, and e-Makbuz creation is asynchronous. The create call
returns a `trackable_jobs` id that is valid for 15 minutes; you poll it until
status is `done`, then read back the issued document via
`?include=active_e_document` on the sales invoice.

```typescript
async function finalise(invoiceId: string) {
  // 1) Decide e-Fatura vs e-Arşiv based on the customer's e-Fatura inbox.
  const invoice = await client.salesInvoice.get(invoiceId, { include: 'contact' });
  const contact = (invoice.included ?? []).find((r: any) => r.type === 'contacts') as any;
  const taxNumber = contact?.attributes?.tax_number;

  const inbox = await client.eInvoiceInboxes.list({ filter: { vkn: taxNumber } });
  const isEFaturaUser = (inbox.data ?? []).length > 0;

  // 2) Create the e-document.
  const created = isEFaturaUser
    ? await client.eInvoice.create({
        data: {
          type: 'e_invoices',
          relationships: {
            invoice: { data: { id: invoiceId, type: 'sales_invoices' } },
          },
        },
      })
    : await client.eArchive.create({
        data: {
          type: 'e_archives',
          relationships: {
            sales_invoice: { data: { id: invoiceId, type: 'sales_invoices' } },
          },
        },
      });

  const jobId = (created.data as { id: string }).id;

  // 3) Poll the trackable job until it reaches a terminal state.
  for (let i = 0; i < 30; i++) {
    const job = await client.trackableJobs.get(jobId);
    const status = (job.data as { attributes: { status: string } }).attributes.status;
    if (status === 'done') break;
    if (status === 'error') throw new Error(`Paraşüt job ${jobId} failed: ${JSON.stringify(job.data)}`);
    await new Promise((r) => setTimeout(r, 2000));
  }

  // 4) Pull the active e-document id off the invoice.
  const refreshed = await client.salesInvoice.get(invoiceId, { include: 'active_e_document' });
  return refreshed;
}
```

Once finalised you can fetch the PDF. The PDF endpoint returns 204 (no body)
until generation finishes, so the client returns `undefined` while you wait:

```typescript
async function fetchEArchivePdf(eArchiveId: string): Promise<ArrayBuffer> {
  for (let i = 0; i < 20; i++) {
    const buf = await client.eArchive.showPdf(eArchiveId);
    if (buf && buf.byteLength > 0) return buf;
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error('PDF generation timed out');
}
```

---

## 4. Sharing one OAuth token across processes (Redis)

Paraşüt access tokens last 2 hours. Refreshing them in every worker eats into
the 10-req/10s quota and creates token-rotation races. Cache the token in
Redis and replay it from anything that needs it.

```typescript
import { createClient } from 'redis';

const redis = createClient({ url: process.env.REDIS_URL });
await redis.connect();

const xid = 'parasut:tenant:acme';

const client = new ParasutClient({
  xid,
  clientId, clientSecret, username, password,
  companyId,
  async onTokenReceived(token, expiresAt) {
    const ttlMs = expiresAt - Date.now();
    if (ttlMs <= 0) return;
    await redis.hSet(`oauth:${xid}`, { token, expiresAt: String(expiresAt) });
    await redis.pExpire(`oauth:${xid}`, ttlMs);
  },
});

// Before initializing, replay any cached token so this process skips the
// password grant and reuses the shared one.
const cached = await redis.hGetAll(`oauth:${xid}`);
if (cached.token && Number(cached.expiresAt) > Date.now()) {
  // The xid must already be known to a BaseModule; constructing the apiHome
  // module by calling initialize once will register it. For greenfield
  // processes, just call initialize() — `onTokenReceived` will populate
  // Redis after the first authentication.
}

await client.initialize();

if (cached.token && Number(cached.expiresAt) > Date.now()) {
  client.updateToken(cached.token, Number(cached.expiresAt), xid);
}
```

Operational notes:

- **Never log tokens.** Redact `token`, `Authorization` headers, and the body of `/oauth/token` responses in your logs.
- **Rotate refresh tokens carefully.** Paraşüt issues a new `refresh_token` each time you redeem one; if two workers redeem the same `refresh_token` simultaneously one of them will fail. Serialize refresh through a single worker, or accept that both will fall back to the password grant.
- **Stagger restarts.** A fleet of workers that all boot at once and all hit `initialize()` will each authenticate against the password grant if Redis is empty, which can trip the 10-req/10s limit on a cold cache.

---

## 5. Robust error handling

Every API failure throws `ParasutApiError`. It preserves the status code and
the JSON:API error envelope so you can branch on `code`/`source`:

```typescript
try {
  await client.contacts.create({
    data: {
      type: 'contacts',
      attributes: { name: '', contact_type: 'company', customer: true, supplier: false },
    },
  });
} catch (err) {
  if (err instanceof ParasutApiError && err.status === 422) {
    const errors = (err.body?.errors ?? []) as Array<{
      source?: { pointer?: string };
      title: string;
      detail?: string;
    }>;
    for (const e of errors) {
      console.warn(`${e.source?.pointer ?? '<root>'}: ${e.title} — ${e.detail}`);
    }
  } else if (err instanceof ParasutApiError && err.status === 429) {
    // The client already enforces the documented 10/10s limit; a 429 here means
    // another instance is hitting Paraşüt with the same credentials. Back off.
    await new Promise((r) => setTimeout(r, 5000));
  } else {
    throw err;
  }
}
```

Network failures (`fetch` rejected without a `Response`) bubble up as plain
`Error` with `Request error: <cause>`. Treat them as retryable.
