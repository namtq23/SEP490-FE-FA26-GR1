import { describe, expect, it } from 'vitest';
import type { MockDb } from '@/mocks/db.types';
import { logManualEdits } from './price-sheet-history.mock';

describe('Lịch sử thao tác — sửa tay', () => {
  it('gộp các lần tự lưu liên tiếp thành một dòng "sửa n ô" (đếm ô khác nhau)', () => {
    const db = { approvalHistory: [] } as unknown as MockDb;
    logManualEdits(db, 'sh', 'u-lan', ['a:1']);
    logManualEdits(db, 'sh', 'u-lan', ['a:1', 'b:2']);
    logManualEdits(db, 'sh', 'u-lan', ['c:3']);
    expect(db.approvalHistory).toHaveLength(1);
    expect(db.approvalHistory[0]).toMatchObject({ action: 'edited', cellCount: 3 });
  });

  it('người khác sửa hoặc có thao tác xen giữa → dòng mới', () => {
    const db = { approvalHistory: [] } as unknown as MockDb;
    logManualEdits(db, 'sh', 'u-lan', ['a:1']);
    logManualEdits(db, 'sh', 'u-minh', ['a:1']);
    expect(db.approvalHistory.map((h) => h.actorId)).toEqual(['u-lan', 'u-minh']);
    logManualEdits(db, 'sh', 'u-lan', []);
    expect(db.approvalHistory).toHaveLength(2);
  });
});
