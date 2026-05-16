/**
 * Shared helpers for stubbing `globalThis.fetch` in unit tests.
 */

export type FetchMock = jest.Mock<Promise<Response>, [input: RequestInfo | URL, init?: RequestInit]>;

export function installFetchMock(): FetchMock {
  const mock = jest.fn() as unknown as FetchMock;
  (globalThis as unknown as { fetch: FetchMock }).fetch = mock;
  return mock;
}

export function jsonResponse(body: unknown, init: { status?: number; statusText?: string; headers?: Record<string, string> } = {}): Response {
  const status = init.status ?? 200;
  return new Response(JSON.stringify(body), {
    status,
    statusText: init.statusText ?? defaultStatusText(status),
    headers: { 'Content-Type': 'application/vnd.api+json', ...(init.headers ?? {}) },
  });
}

/**
 * Returns a factory that produces a fresh `Response` on each call. Use this
 * with `mockImplementation` when the same fetch mock will be hit more than
 * once — `mockResolvedValue` would hand the same Response repeatedly and the
 * second `.json()` / `.text()` would throw "Body has already been read".
 */
export function jsonResponseFactory(body: unknown, init: { status?: number; statusText?: string; headers?: Record<string, string> } = {}): () => Promise<Response> {
  return () => Promise.resolve(jsonResponse(body, init));
}

export function emptyResponse(status = 204, statusText?: string): Response {
  return new Response(null, { status, statusText: statusText ?? defaultStatusText(status) });
}

export function arrayBufferResponse(bytes: ArrayBuffer | Uint8Array, init: { status?: number; contentType?: string } = {}): Response {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  // Copy into a plain ArrayBuffer so the Response BodyInit overload is happy
  // regardless of @types/node's evolving Uint8Array<ArrayBufferLike> generic.
  const buffer = view.slice().buffer;
  const status = init.status ?? 200;
  return new Response(buffer, {
    status,
    statusText: defaultStatusText(status),
    headers: { 'Content-Type': init.contentType ?? 'application/pdf' },
  });
}

export function errorResponse(status: number, body: unknown, statusText?: string): Response {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    statusText: statusText ?? defaultStatusText(status),
    headers: { 'Content-Type': 'application/vnd.api+json' },
  });
}

function defaultStatusText(status: number): string {
  switch (status) {
    case 200: return 'OK';
    case 201: return 'Created';
    case 204: return 'No Content';
    case 400: return 'Bad Request';
    case 401: return 'Unauthorized';
    case 404: return 'Not Found';
    case 422: return 'Unprocessable Entity';
    case 429: return 'Too Many Requests';
    case 500: return 'Internal Server Error';
    default: return 'Unknown';
  }
}

/**
 * Decode a fetch call's URL into base + sorted query params for stable
 * comparison. Returns the original string when parsing fails.
 */
export function splitUrl(url: string): { base: string; params: URLSearchParams } {
  const idx = url.indexOf('?');
  if (idx === -1) return { base: url, params: new URLSearchParams() };
  return { base: url.slice(0, idx), params: new URLSearchParams(url.slice(idx + 1)) };
}

/**
 * Read the OAuth token request body (URL-encoded) from a fetch call.
 */
export function readFormBody(init: RequestInit | undefined): URLSearchParams {
  const body = init?.body;
  if (typeof body !== 'string') {
    throw new Error('expected string body for form-encoded request');
  }
  return new URLSearchParams(body);
}
