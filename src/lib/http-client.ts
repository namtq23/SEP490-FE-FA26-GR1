import { API_BASE_URL } from './config';
import { getAuthToken, notifySessionExpired } from './session';

/** Lỗi HTTP có mã trạng thái, câu chữ tiếng Việt cho người dùng. */
export class HttpError extends Error {
  readonly status: number;
  readonly code?: string;
  /** `details` của BE, vd lỗi theo trường `[{ path: 'code', message }]` (400 validate, 409 trùng mã). */
  readonly details?: unknown;
  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type Query = Record<string, string | number | boolean | undefined | null | string[]>;

function buildUrl(path: string, query?: Query): string {
  const url = `${API_BASE_URL}${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Query,
  timeoutMs?: number,
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(buildUrl(path, query), {
    method,
    credentials: 'include',
    signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let message = 'Chưa lưu được — Thử lại';
    let code: string | undefined;
    let details: unknown;
    try {
      const data = await res.json();
      if (data && typeof data === 'object') {
        if ('message' in data && typeof data.message === 'string') message = data.message;
        if ('code' in data && typeof data.code === 'string') code = data.code;
        if ('details' in data) details = data.details;
        else if ('conflicts' in data) details = data.conflicts;
      }
    } catch {
      const text = await res.text().catch(() => '');
      if (text) message = text;
    }
    if (res.status === 401 && !path.includes('/auth/login')) {
      notifySessionExpired();
    }
    throw new HttpError(res.status, message, code, details);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Stub client cho API thật (`VITE_USE_MOCK=false`). Màn hình không gọi trực tiếp — chỉ qua service. */
export const httpClient = {
  postWithTimeout: <T>(path: string, body: unknown, timeoutMs: number) =>
    request<T>('POST', path, body, undefined, timeoutMs),
  get: <T>(path: string, query?: Query) => request<T>('GET', path, undefined, query),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
