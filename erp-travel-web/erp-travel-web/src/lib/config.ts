/** Cấu hình môi trường. `VITE_USE_MOCK=false` → service dùng API thật qua httpClient. */
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
