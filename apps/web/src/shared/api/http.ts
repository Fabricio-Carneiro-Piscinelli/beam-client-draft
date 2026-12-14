import type { ApiErrorBody } from '@beam/contracts';

export class ApiError extends Error {
  override name = 'ApiError';
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Calls the API (/api, proxied by Vite in development) and returns the JSON or throws ApiError. */
export async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(response.status, body?.error ?? `Error ${response.status} calling the API.`);
  }
  return (await response.json()) as T;
}

export const postJson = <T>(path: string, body: unknown) => http<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const deleteJson = <T>(path: string) => http<T>(path, { method: 'DELETE' });
