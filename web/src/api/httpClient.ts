import type { ProblemDetail } from './types';

export const DEFAULT_ORGANIZATION_ID = 1;

const configuredApiUrl: unknown = import.meta.env.VITE_API_URL;
const API_BASE_URL = (
  typeof configuredApiUrl === 'string' && configuredApiUrl !== ''
    ? configuredApiUrl
    : 'http://localhost:8080/api/v1'
).replace(/\/$/, '');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

/** RFC 7807 error returned by the backend API. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly problem: ProblemDetail;

  constructor(problem: ProblemDetail) {
    super(problem.detail ?? problem.title);
    this.name = 'ApiError';
    this.status = problem.status;
    this.code = problem.code;
    this.problem = problem;
  }
}

export function readCsrfToken(): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const match = document.cookie
    .split(';')
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith('XSRF-TOKEN='));
  if (match === undefined) {
    return null;
  }
  return decodeURIComponent(match.slice('XSRF-TOKEN='.length));
}

export function buildQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const encoded = search.toString();
  return encoded === '' ? '' : `?${encoded}`;
}

function buildHeaders(method: string, options: RequestOptions): Headers {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (!SAFE_METHODS.has(method.toUpperCase())) {
    const csrfToken = readCsrfToken();
    if (csrfToken !== null) {
      headers.set('X-XSRF-TOKEN', csrfToken);
    }
  }
  return headers;
}

async function parseProblem(response: Response): Promise<ProblemDetail> {
  try {
    const parsed = (await response.json()) as Partial<ProblemDetail>;
    return {
      ...parsed,
      title: parsed.title ?? response.statusText,
      status: parsed.status ?? response.status,
    };
  } catch {
    return {
      title: response.statusText || 'Request failed',
      status: response.status,
      detail: 'The server returned an unexpected error.',
    };
  }
}

async function sendRequest(path: string, options: RequestOptions = {}): Promise<Response> {
  const method = options.method ?? 'GET';
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: 'include',
    headers: buildHeaders(method, options),
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (!response.ok) {
    throw new ApiError(await parseProblem(response));
  }
  return response;
}

export async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await sendRequest(path, options);
  return (await response.json()) as T;
}

export async function requestVoid(path: string, options: RequestOptions = {}): Promise<void> {
  await sendRequest(path, options);
}
