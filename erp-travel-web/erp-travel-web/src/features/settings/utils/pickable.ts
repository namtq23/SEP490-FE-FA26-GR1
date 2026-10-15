import type { Id } from '@/types/common';

/**
 * Mục danh mục còn chọn được: bỏ mùa/phân khúc `disabled` (Đã tắt) khỏi mọi bộ chọn, nhưng giữ mục
 * đang được chọn sẵn (báo giá/quy tắc cũ) để nhãn của nó vẫn hiện đúng.
 */
export function pickable<T extends { id: Id; disabled?: boolean }>(
  items: readonly T[] | undefined,
  keep?: Id | readonly Id[] | null,
): T[] {
  const kept = new Set(keep == null ? [] : typeof keep === 'string' ? [keep] : keep);
  return (items ?? []).filter((i) => !i.disabled || kept.has(i.id));
}
