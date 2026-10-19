import { useEffect, useState } from 'react';

/** Độ trễ chuẩn cho ô tìm kiếm gọi API (list, dropdown). */
export const SEARCH_DEBOUNCE_MS = 400;

/**
 * Giá trị chỉ cập nhật sau khi ngừng thay đổi `delay` ms — dùng cho search gọi API để
 * không bắn request theo từng phím. Đưa giá trị trả về vào queryKey của React Query.
 */
export function useDebouncedValue<T>(value: T, delay = SEARCH_DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
