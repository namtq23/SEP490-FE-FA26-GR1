import { API_BASE_URL } from './config';
import { clearSession, getAccessToken } from './session';

/** Lỗi HTTP có mã trạng thái, câu chữ tiếng Việt cho người dùng. */
export class HttpError extends Error {
  readonly status: number;
  /** Mã lỗi chuẩn của BE, vd `VALIDATION_ERROR`, `FORBIDDEN`. */
  readonly code?: string;
  /** Chi tiết lỗi (vd lỗi từng trường khi validate). */
  readonly details?: unknown;
  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Trang danh sách chuẩn của BE: `{ data, meta }`. */
export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

/** Tham số chung của mọi API danh sách (paging + search). */
export interface PageQuery {
  page?: number;
  pageSize?: number;
  search?: string;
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

const FALLBACK_MESSAGE = 'Chưa lưu được — Thử lại';
const STATUS_MESSAGES: Record<number, string> = {
  401: 'Phiên đăng nhập đã hết — Đăng nhập lại',
  403: 'Bạn không có quyền thực hiện thao tác này',
  404: 'Không tìm thấy dữ liệu',
};

/** Đọc lỗi chuẩn của BE `{ statusCode, code, message, details }`; body lạ → câu mặc định theo mã. */
async function toHttpError(res: Response): Promise<HttpError> {
  const text = await res.text().catch(() => '');
  try {
    const body = JSON.parse(text) as { code?: string; message?: string; details?: unknown };
    if (body && typeof body.message === 'string') {
      return new HttpError(res.status, body.message, body.code, body.details);
    }
  } catch {
    /* không phải JSON */
  }
  return new HttpError(res.status, STATUS_MESSAGES[res.status] ?? FALLBACK_MESSAGE);
}

/** Báo cho AuthProvider khi token hết hạn/không hợp lệ (401) để về trang đăng nhập. */
let unauthorizedHandler: (() => void) | null = null;
export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(buildUrl(path, query), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const error = await toHttpError(res);
    // 401 khi đã có token = phiên hết hạn. 401 lúc đăng nhập (chưa có token) chỉ là sai mật khẩu.
    if (res.status === 401 && token) {
      clearSession();
      unauthorizedHandler?.();
    }
    throw error;
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Client cho API thật. Màn hình không gọi trực tiếp — chỉ qua service. */
export const httpClient = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, undefined, query),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
