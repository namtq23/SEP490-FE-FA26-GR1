import { useEffect, useRef, useState } from 'react';

/**
 * Ô tìm giữ chữ đang gõ ở state riêng, ngừng gõ debounceMs mới ghi ra ngoài (vd lên URL): ghi mỗi phím khi
 * giá trị ngoài cập nhật trễ (transition của router) làm ô nhập bị gán lại giữa lúc bộ gõ Telex/VNI đang
 * ghép dấu, gây loạn chữ. `value`/`onChange` là cặp state bên ngoài (vd `values.q`/`setFilter`).
 */
export function useFilterBarSearch(
  value: string,
  onChange: (next: string) => void,
  debounceMs = 250,
): [string, (next: string) => void] {
  const [q, setQ] = useState(value);
  // Giá trị đã ghi ra ngoài lần gần nhất: khác giá trị này nghĩa là đổi từ ngoài (vd "Xoá lọc").
  const committed = useRef(value);

  useEffect(() => {
    if (value === committed.current) return;
    committed.current = value;
    setQ(value);
  }, [value]);

  useEffect(() => {
    if (q === committed.current) return;
    const timer = setTimeout(() => {
      committed.current = q;
      onChange(q);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [q, onChange, debounceMs]);

  return [q, setQ];
}
