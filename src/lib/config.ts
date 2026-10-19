/** Cấu hình môi trường. `VITE_USE_MOCK=false` → service dùng API thật qua httpClient. */
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';

/** Gốc API thật (BE gắn mọi route dưới /api/v1). Dev: Vite proxy `/api` → BE, khỏi CORS. */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

/** Feature đã nối API thật dù đang mock toàn cục — bật dần từng feature (`VITE_REAL_API_FEATURES=auth,suppliers`). */
const REAL_API_FEATURES = new Set(
  (import.meta.env.VITE_REAL_API_FEATURES ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);

/** Feature này có dùng mock không. Service chọn `isMock('x') ? xMock : xApi`. */
export function isMock(feature: string): boolean {
  return USE_MOCK && !REAL_API_FEATURES.has(feature);
}
