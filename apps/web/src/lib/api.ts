import type { ApiErrorBody } from '@pawsconnect/shared';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1';

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = (await res.json().catch(() => null)) as
    | T
    | ApiErrorBody
    | null;

  if (!res.ok) {
    const errBody = data as ApiErrorBody | null;
    throw new ApiClientError(
      errBody?.error?.code ?? 'REQUEST_FAILED',
      errBody?.error?.message ?? 'Something went wrong. Please try again.',
      res.status,
    );
  }

  return data as T;
}
