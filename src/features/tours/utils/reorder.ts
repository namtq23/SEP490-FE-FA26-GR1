/** Trả mảng mới với phần tử `from` chuyển sang vị trí `to`. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return [...list];
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved as T);
  return next;
}

/**
 * Vị trí thả khi kéo dòng `from` tới toạ độ dọc `y`.
 * `mids` là toạ độ giữa của từng dòng theo thứ tự hiện tại; dòng đang kéo bị bỏ qua.
 */
export function dropIndex(mids: readonly number[], y: number, from: number): number {
  let target = 0;
  for (let i = 0; i < mids.length; i++) {
    if (i === from) continue;
    if (y > mids[i]!) target = i < from ? i + 1 : i;
  }
  return Math.min(Math.max(target, 0), mids.length - 1);
}

/** Trả mảng mới với hai phần tử `a` và `b` đổi chỗ cho nhau (các phần tử khác giữ nguyên vị trí). */
export function swapItems<T>(list: readonly T[], a: number, b: number): T[] {
  if (a === b || a < 0 || b < 0 || a >= list.length || b >= list.length) return [...list];
  const next = [...list];
  [next[a], next[b]] = [next[b] as T, next[a] as T];
  return next;
}
