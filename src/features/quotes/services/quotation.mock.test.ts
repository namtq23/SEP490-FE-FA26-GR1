import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { quotationService } from './quotation.service';

async function findByCode(code: string) {
  const rows = await quotationService.list({});
  const row = rows.find((r) => r.quote.code === code);
  if (!row) throw new Error(`not found: ${code}`);
  return row.quote;
}

describe('quotationMock', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-thuha');
  });

  describe('list', () => {
    it('trả danh sách báo giá kèm tên chủ sở hữu, phân khúc, giá/pax, lợi nhuận', async () => {
      const rows = await quotationService.list({});
      const row = rows.find((r) => r.quote.code === 'BG-2026-0142');
      expect(row).toBeDefined();
      expect(row!.ownerName).toBe('Trần Thu Hà');
      expect(row!.segmentName).toBeTruthy();
      expect(typeof row!.pricePerPaxUsd).toBe('number');
    });

    it('lọc theo search (mã/đối tác/tour)', async () => {
      const rows = await quotationService.list({ search: 'Formosa' });
      expect(rows.every((r) => r.quote.partnerName.includes('Formosa'))).toBe(true);
      expect(rows.length).toBeGreaterThan(0);
    });

    it('lọc theo status', async () => {
      const rows = await quotationService.list({ status: 'confirmed' });
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((r) => r.quote.status === 'confirmed')).toBe(true);
    });

    it('lọc "mine" = báo giá của người đang đăng nhập', async () => {
      const rows = await quotationService.list({ mine: true });
      expect(rows.every((r) => r.quote.ownerId === 'u-thuha')).toBe(true);
    });

    it('bỏ các bản bị thay (supersededById) khỏi danh sách', async () => {
      const sent = await findByCode('BG-2026-0138');
      const reopened = await quotationService.reopen(sent.id);
      const rows = await quotationService.list({});
      expect(rows.some((r) => r.quote.id === sent.id)).toBe(false);
      expect(rows.some((r) => r.quote.id === reopened.id)).toBe(true);
    });
  });

  describe('create', () => {
    it('tạo báo giá mới ở trạng thái Nháp, phương án A, lịch trình theo số ngày', async () => {
      const quote = await quotationService.create({
        partnerName: 'Đối tác mới',
        partnerCountry: 'VN',
        tourName: 'Tour thử nghiệm',
        segmentId: 'seg-east-asia',
        departureDate: '2026-12-20',
        days: 3,
        nights: 2,
        pax: 10,
        groupFoc: 0,
        exchangeRate: 26000,
        noShopping: false,
        markupPct: 10,
      });
      expect(quote.status).toBe('draft');
      expect(quote.revision).toBe(0);
      expect(quote.options).toEqual([{ code: 'A' }]);
      expect(quote.selectedOption).toBe('A');
      expect(quote.itinerary).toHaveLength(3);
      expect(quote.items).toEqual([]);
      expect(quote.ownerId).toBe('u-thuha');
      expect(quote.code).toMatch(/^BG-\d{4}-\d{4}$/);
    });
  });

  describe('updateHeader', () => {
    it('cập nhật trường tiêu đề của bản Nháp', async () => {
      const draft = await findByCode('BG-2026-0142');
      const updated = await quotationService.updateHeader(draft.id, { markupPct: 20 });
      expect(updated.markupPct).toBe(20);
    });

    it('tăng số ngày: thêm ngày trống vào lịch trình, giữ ngày cũ', async () => {
      const draft = await findByCode('BG-2026-0142');
      const updated = await quotationService.updateHeader(draft.id, { days: 7 });
      expect(updated.itinerary).toHaveLength(7);
      expect(updated.itinerary[0]).toMatchObject({ title: 'Hà Nội' });
      expect(updated.itinerary[5]).toMatchObject({ title: '' });
    });

    it('giảm số ngày: lọc bỏ dòng dịch vụ ở ngày bị cắt', async () => {
      const draft = await findByCode('BG-2026-0142');
      const updated = await quotationService.updateHeader(draft.id, { days: 2 });
      expect(updated.itinerary).toHaveLength(2);
      expect(updated.items.every((i) => i.dayNo <= 2)).toBe(true);
      expect(updated.items.length).toBeGreaterThan(0);
    });

    it('báo giá chỉ-đọc (đã gửi) không sửa được', async () => {
      const sent = await findByCode('BG-2026-0138');
      await expect(quotationService.updateHeader(sent.id, { markupPct: 5 })).rejects.toThrow(
        'Báo giá chỉ đọc',
      );
    });
  });

  describe('updateItinerary', () => {
    it('thay lịch trình của bản Nháp', async () => {
      const draft = await findByCode('BG-2026-0142');
      const updated = await quotationService.updateItinerary(draft.id, [
        { dayNo: 1, title: 'Ngày mới' },
      ]);
      expect(updated.itinerary).toEqual([{ dayNo: 1, title: 'Ngày mới' }]);
    });
  });

  describe('markSent', () => {
    it('chặn gửi khi còn blocker (ví dụ: chưa đủ điều kiện gửi)', async () => {
      const quote = await quotationService.create({
        partnerName: 'Đối tác trống',
        partnerCountry: 'VN',
        tourName: 'Tour trống',
        segmentId: 'seg-east-asia',
        departureDate: '2026-12-20',
        days: 1,
        nights: 0,
        pax: 1,
        groupFoc: 0,
        exchangeRate: 26000,
        noShopping: false,
        markupPct: 10,
      });
      await expect(quotationService.markSent(quote.id)).rejects.toThrow();
    });

    it('ghi nhận đã gửi khi không còn blocker, lưu kèm lý do và snapshot tổng', async () => {
      const draft = await findByCode('BG-2026-0142');
      const sent = await quotationService.markSent(draft.id, '  đã gửi qua email  ');
      expect(sent.status).toBe('sent');
      expect(sent.statusReason).toBe('đã gửi qua email');
      expect(sent.totalsSnapshot).toBeDefined();
      expect(sent.sentAt).toBeDefined();
    });
  });

  describe('markUnderReview', () => {
    it('yêu cầu lý do', async () => {
      const sent = await findByCode('BG-2026-0138');
      await expect(quotationService.markUnderReview(sent.id, '   ')).rejects.toThrow('Nhập lý do');
    });

    it('chỉ báo giá Đã gửi mới chuyển sang Đang xem xét', async () => {
      const draft = await findByCode('BG-2026-0142');
      await expect(quotationService.markUnderReview(draft.id, 'đang cân nhắc')).rejects.toThrow(
        'Chỉ báo giá Đã gửi',
      );
    });

    it('chuyển báo giá đã gửi sang đang xem xét', async () => {
      const sent = await findByCode('BG-2026-0138');
      const result = await quotationService.markUnderReview(sent.id, 'đối tác cần thêm thời gian');
      expect(result.status).toBe('under_review');
      expect(result.statusReason).toBe('đối tác cần thêm thời gian');
    });
  });

  describe('confirm', () => {
    it('chỉ xác nhận được báo giá Đã gửi / Đang xem xét', async () => {
      const draft = await findByCode('BG-2026-0142');
      await expect(quotationService.confirm(draft.id)).rejects.toThrow('Chỉ xác nhận được');
    });

    it('xác nhận báo giá đã gửi: trạng thái đoàn chuyển sang chuẩn bị', async () => {
      const sent = await findByCode('BG-2026-0138');
      const confirmed = await quotationService.confirm(sent.id, 'khách đồng ý');
      expect(confirmed.status).toBe('confirmed');
      expect(confirmed.groupStatus).toBe('PREPARING');
      expect(confirmed.confirmedAt).toBeDefined();
      expect(confirmed.totalsSnapshot).toBeDefined();
    });
  });

  describe('cancel', () => {
    it('yêu cầu lý do huỷ', async () => {
      const draft = await findByCode('BG-2026-0142');
      await expect(quotationService.cancel(draft.id, '')).rejects.toThrow('Nhập lý do huỷ');
    });

    it('huỷ báo giá Nháp/Đã gửi/Đang xem xét', async () => {
      const draft = await findByCode('BG-2026-0142');
      const cancelled = await quotationService.cancel(draft.id, 'khách đổi ý');
      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.cancelReason).toBe('khách đổi ý');
      expect(cancelled.statusReason).toBe('khách đổi ý');
      expect(cancelled.cancelledAt).toBeDefined();
    });

    it('không huỷ được báo giá đã xác nhận', async () => {
      const confirmed = await findByCode('BG-2026-0131');
      await expect(quotationService.cancel(confirmed.id, 'lý do bất kỳ')).rejects.toThrow(
        'Không huỷ được',
      );
    });
  });

  describe('reopen', () => {
    it('chỉ mở lại được báo giá Đã gửi', async () => {
      const draft = await findByCode('BG-2026-0142');
      await expect(quotationService.reopen(draft.id)).rejects.toThrow('Chỉ mở lại được');
    });

    it('mở lại báo giá đã gửi → tạo Bản sửa n (Nháp), giữ mã, tăng revision', async () => {
      const sent = await findByCode('BG-2026-0138');
      const draft = await quotationService.reopen(sent.id);
      expect(draft.status).toBe('draft');
      expect(draft.code).toBe(sent.code);
      expect(draft.revision).toBeGreaterThan(sent.revision);
      expect(draft.previousRevisionId).toBe(sent.id);

      const revisions = await quotationService.revisions(sent.id);
      expect(revisions.map((r) => r.id)).toContain(draft.id);
      expect(revisions.map((r) => r.id)).toContain(sent.id);
    });
  });

  describe('duplicate', () => {
    it('nhân bản báo giá thành bản Nháp mới với mã mới, giữ snapshot dòng', async () => {
      const source = await findByCode('BG-2026-0142');
      const copy = await quotationService.duplicate(source.id);
      expect(copy.id).not.toBe(source.id);
      expect(copy.code).not.toBe(source.code);
      expect(copy.status).toBe('draft');
      expect(copy.clonedFromId).toBe(source.id);
      expect(copy.items).toHaveLength(source.items.length);
    });
  });

  describe('partnerSuggestions', () => {
    it('trả danh sách tên đối tác duy nhất, sắp xếp theo alphabet tiếng Việt', async () => {
      const partners = await quotationService.partnerSuggestions();
      expect(new Set(partners).size).toBe(partners.length);
      const sorted = [...partners].sort((a, b) => a.localeCompare(b, 'vi'));
      expect(partners).toEqual(sorted);
      expect(partners).toContain('Formosa Travel');
    });
  });

  describe('get / revisions', () => {
    it('get trả báo giá theo id', async () => {
      const found = await findByCode('BG-2026-0142');
      const fetched = await quotationService.get(found.id);
      expect(fetched.code).toBe('BG-2026-0142');
    });

    it('revisions trả các bản cùng mã, sắp theo revision tăng', async () => {
      const found = await findByCode('BG-2026-0142');
      const revisions = await quotationService.revisions(found.id);
      expect(revisions).toHaveLength(1);
      expect(revisions[0].id).toBe(found.id);
    });
  });
});
