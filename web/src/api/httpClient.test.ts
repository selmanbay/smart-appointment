import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, buildQuery, readCsrfToken, requestJson } from './httpClient';

describe('httpClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/';
  });

  it('builds query strings without empty values', () => {
    expect(buildQuery({ date: '2026-12-22', staffId: 1, query: '', isActive: undefined })).toBe(
      '?date=2026-12-22&staffId=1',
    );
    expect(buildQuery({})).toBe('');
  });

  it('reads XSRF-TOKEN cookie and sends X-XSRF-TOKEN on POST', async () => {
    document.cookie = 'XSRF-TOKEN=abc-123; path=/';
    expect(readCsrfToken()).toBe('abc-123');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await requestJson<{ ok: boolean }>('/appointments', { method: 'POST', body: { serviceId: 1 } });

    const [, init] = fetchSpy.mock.calls[0] ?? [];
    const headers = new Headers(init?.headers);
    expect(headers.get('X-XSRF-TOKEN')).toBe('abc-123');
    expect(init?.credentials).toBe('include');
  });

  it('throws ApiError with RFC 7807 detail and code on error responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          title: 'Slot no longer available',
          status: 409,
          detail: 'Choose another time.',
          code: 'SLOT_TAKEN',
        }),
        { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
      ),
    );

    await expect(requestJson('/appointments', { method: 'POST', body: {} })).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'SLOT_TAKEN',
      message: 'Choose another time.',
    } satisfies Partial<ApiError>);
  });
});
