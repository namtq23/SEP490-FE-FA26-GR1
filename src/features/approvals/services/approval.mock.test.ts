import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { approvalMock } from './approval.mock';

describe('approvalMock.queue', () => {
  beforeEach(() => mockStore.reset());

  it('chỉ trả bảng Chờ duyệt, sắp theo thời gian gửi (lâu nhất trước), kèm tên người gửi và số ô lệch', async () => {
    const queue = await approvalMock.queue();
    expect(queue.length).toBeGreaterThan(0);
    expect(queue.every((r) => r.sheet.status === 'pending')).toBe(true);
    const submittedTimes = queue.map((r) => r.sheet.submittedAt ?? '');
    expect(submittedTimes).toEqual([...submittedTimes].sort());
    const lasiesta = queue.find((r) => r.sheet.id === 'sh-lasiesta-td26');
    expect(lasiesta).toBeTruthy();
    expect(lasiesta?.submitterName).toBe('Phạm Ngọc Lan');
    expect(typeof lasiesta?.conflictCount).toBe('number');
  });

  it('lọc theo serviceTypes', async () => {
    const vehicleOnly = await approvalMock.queue({ serviceTypes: ['vehicle'] });
    expect(vehicleOnly.length).toBeGreaterThan(0);
    expect(vehicleOnly.every((r) => r.sheet.serviceType === 'vehicle')).toBe(true);
    expect(vehicleOnly.some((r) => r.sheet.id === 'sh-lasiesta-td26')).toBe(false);
  });
});

describe('approvalMock.approve', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-hung'); // Quản lý Xe–Visa — duyệt Việt Trans
  });

  it('báo lỗi không tìm thấy khi sheetId sai', async () => {
    await expect(approvalMock.approve('sh-khong-ton-tai', { effectiveFrom: '2027-03-01', effectiveTo: '2027-04-01' })).rejects.toThrow(
      'Không tìm thấy bảng giá',
    );
  });

  it('báo lỗi khi bảng không ở trạng thái Chờ duyệt', async () => {
    await expect(
      approvalMock.approve('sh-novotel-td25', { effectiveFrom: '2025-01-01', effectiveTo: '2025-02-01' }),
    ).rejects.toThrow('Bảng giá không ở trạng thái Chờ duyệt');
  });

  it('báo lỗi khi HĐ và mùa không giao nhau', async () => {
    // Đẩy mùa của sh-viettrans-xuan27 ra khỏi phạm vi HĐ (ct-vtr-2026: 2026-07-01 → 2027-06-30).
    setSeasonRange('ss-xuan27', '2099-01-01', '2099-02-01');
    await expect(
      approvalMock.approve('sh-viettrans-xuan27', { effectiveFrom: '2027-03-01', effectiveTo: '2027-04-01' }),
    ).rejects.toThrow('HĐ và mùa không giao nhau');
  });

  it('báo lỗi khi hiệu lực nhập ngoài khoảng HĐ ∩ mùa', async () => {
    await expect(
      approvalMock.approve('sh-viettrans-xuan27', { effectiveFrom: '2099-01-01', effectiveTo: '2099-02-01' }),
    ).rejects.toThrow('Hiệu lực phải nằm trong');
  });

  it('báo lỗi khi hiệu lực kết thúc trước ngày bắt đầu', async () => {
    await expect(
      approvalMock.approve('sh-viettrans-xuan27', { effectiveFrom: '2027-04-01', effectiveTo: '2027-03-01' }),
    ).rejects.toThrow('Hiệu lực phải nằm trong');
  });

  it('duyệt thành công: đổi trạng thái, ghi lịch sử, gửi thông báo và nhật ký', async () => {
    const approved = await approvalMock.approve('sh-viettrans-xuan27', {
      effectiveFrom: '2027-02-16',
      effectiveTo: '2027-04-30',
      note: 'Khớp HĐ phụ lục mới',
    });
    expect(approved.status).toBe('approved');
    expect(approved.approvedBy).toBe('u-hung');
    expect(approved.effectiveFrom).toBe('2027-02-16');
    expect(approved.effectiveTo).toBe('2027-04-30');

    const history = mockStore.read((db) =>
      db.approvalHistory.filter((h) => h.sheetId === 'sh-viettrans-xuan27' && h.action === 'approved'),
    );
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ action: 'approved', actorId: 'u-hung' });

    const notifications = mockStore.read((db) => db.notifications.filter((n) => n.kind === 'sheet_approved'));
    expect(notifications.some((n) => n.recipientId === 'u-duc')).toBe(true);

    const audit = mockStore.read((db) => db.auditLogs[0]);
    expect(audit).toMatchObject({ action: 'duyệt bảng giá', before: 'Chờ duyệt', after: 'Đã duyệt' });
  });

  it('duyệt bảng mới hết hiệu lực các bản Đã duyệt khác cùng HĐ × mùa', async () => {
    // Chèn một bản "Đã duyệt" giả cùng HĐ × mùa với sh-viettrans-xuan27 để kiểm tra logic thôi hiệu lực.
    mockStore.write(['priceSheets'], (db) => {
      const pending = db.priceSheets.find((s) => s.id === 'sh-viettrans-xuan27')!;
      db.priceSheets.push({
        ...pending,
        id: 'sh-viettrans-xuan27-old',
        status: 'approved',
        approvedBy: 'u-hung',
        approvedAt: '2027-01-01T00:00:00.000Z',
        effectiveFrom: '2027-02-16',
        effectiveTo: '2027-04-30',
      });
    });

    await approvalMock.approve('sh-viettrans-xuan27', {
      effectiveFrom: '2027-02-16',
      effectiveTo: '2027-04-30',
    });

    const old = mockStore.read((db) => db.priceSheets.find((s) => s.id === 'sh-viettrans-xuan27-old'));
    expect(old?.status).toBe('expired');
  });
});

describe('approvalMock.returnSheet', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-minh'); // Quản lý Lưu trú — trả về La Siesta
  });

  it('báo lỗi khi thiếu ghi chú', async () => {
    await expect(
      approvalMock.returnSheet('sh-lasiesta-td26', { reason: 'wrong_price', note: '   ', flaggedCellIds: [] }),
    ).rejects.toThrow('Nhập ghi chú lý do trả về');
  });

  it('báo lỗi khi bảng không ở trạng thái Chờ duyệt', async () => {
    await expect(
      approvalMock.returnSheet('sh-novotel-td25', { reason: 'wrong_price', note: 'sai giá', flaggedCellIds: [] }),
    ).rejects.toThrow('Bảng giá không ở trạng thái Chờ duyệt');
  });

  it('trả về thành công: đổi trạng thái, lưu returnInfo, ghi lịch sử, gửi thông báo và nhật ký', async () => {
    const cellIds = mockStore.read((db) =>
      db.priceCells.filter((c) => c.sheetId === 'sh-lasiesta-td26').slice(0, 2).map((c) => c.id),
    );
    const returned = await approvalMock.returnSheet('sh-lasiesta-td26', {
      reason: 'missing_surcharge',
      note: 'Thiếu phụ thu phòng đơn',
      flaggedCellIds: cellIds,
    });
    expect(returned.status).toBe('returned');
    expect(returned.returnInfo).toMatchObject({
      reason: 'missing_surcharge',
      note: 'Thiếu phụ thu phòng đơn',
      by: 'u-minh',
      flaggedCellIds: cellIds,
    });

    const history = mockStore.read((db) =>
      db.approvalHistory.filter((h) => h.sheetId === 'sh-lasiesta-td26' && h.action === 'returned'),
    );
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ action: 'returned', reason: 'missing_surcharge', cellCount: cellIds.length });

    const notifications = mockStore.read((db) => db.notifications.filter((n) => n.kind === 'sheet_returned'));
    expect(notifications.some((n) => n.recipientId === 'u-lan')).toBe(true);

    const audit = mockStore.read((db) => db.auditLogs[0]);
    expect(audit).toMatchObject({ action: 'trả về bảng giá', before: 'Chờ duyệt', after: 'Bị trả về' });
  });
});

function setSeasonRange(seasonId: string, startDate: string, endDate: string): void {
  mockStore.write(['seasons'], (db) => {
    const season = db.seasons.find((s) => s.id === seasonId);
    if (season) {
      season.startDate = startDate as typeof season.startDate;
      season.endDate = endDate as typeof season.endDate;
    }
  });
}
