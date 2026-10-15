import { now } from '@/lib/clock';
import { newId } from '@/mocks/mock-utils';
import type { MockDb } from '@/mocks/db.types';
import type { Id } from '@/types/common';

/** Gộp các lần sửa tay liên tiếp thành một dòng "sửa n ô" trong Lịch sử thao tác (không ghi mỗi lần tự lưu). */
const MERGE_WINDOW_MS = 30 * 60_000;
/** id dòng lịch sử → các ô đã sửa (chỉ trong phiên; tải lại trang thì bắt đầu dòng mới). */
const touched = new Map<Id, Set<string>>();

export function logManualEdits(db: MockDb, sheetId: Id, actorId: Id, cellKeys: string[]): void {
  if (cellKeys.length === 0) return;
  const last = db.approvalHistory
    .filter((h) => h.sheetId === sheetId)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  const recent = last && Date.now() - new Date(last.at).getTime() < MERGE_WINDOW_MS;
  if (last && recent && last.action === 'edited' && last.actorId === actorId) {
    const keys = touched.get(last.id) ?? new Set<string>();
    cellKeys.forEach((k) => keys.add(k));
    touched.set(last.id, keys);
    last.cellCount = Math.max(last.cellCount ?? 0, keys.size);
    last.at = now();
    return;
  }
  const id = newId('ah');
  touched.set(id, new Set(cellKeys));
  db.approvalHistory.push({
    id,
    sheetId,
    action: 'edited',
    actorId,
    at: now(),
    cellCount: new Set(cellKeys).size,
  });
}
