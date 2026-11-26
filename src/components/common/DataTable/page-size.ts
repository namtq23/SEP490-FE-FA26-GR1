/** Phân trang 25/50/100 (EXPERIENCE › DataTable). */
export const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

/** Đọc `pageSize` trên URL; chỉ nhận 25/50/100, còn lại về 25. */
export function pageSizeFromParams(params: URLSearchParams): number {
  const n = Number(params.get('pageSize'));
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(n) ? n : PAGE_SIZE_OPTIONS[0];
}
