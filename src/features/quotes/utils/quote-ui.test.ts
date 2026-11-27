import { describe, expect, it } from 'vitest';
import { parseCellNumber } from './cell-number';
import { manualItemSchema, toManualInput } from './manual-item-schema';
import { formatMarginPct } from './margin-format';
import { applyEdits, daysWithItemsBeyond, mergeEdits, newItemIds } from './draft-ops';
import { countByStatus, matchesFilter, normalizeSearch } from './list-filters';
import { artForDay, placesIn, translateDayTitle, translatePlaces } from '@/lib/places';
import {
  headerToFormValues,
  parseHeaderField,
  quoteHeaderSchema,
  segmentDefaultMarkup,
} from './quote-form-schema';
import { formatQuoteCode, isEditableStatus, latestRevision, nextRevisionNumber } from './revision';
import { hotel, makeItem, makeQuote } from './pricing.fixtures';

describe('Bản sửa đổi', () => {
  const quotes = [
    { code: 'BG-2026-0131', revision: 0, supersededById: 'q2' },
    { code: 'BG-2026-0131', revision: 1, supersededById: 'q3' },
    { code: 'BG-2026-0131', revision: 2, supersededById: undefined },
    { code: 'BG-2026-0142', revision: 0, supersededById: undefined },
  ];

  it('bản sửa kế tiếp = lớn nhất cùng mã + 1; mã chưa có → 0', () => {
    expect(nextRevisionNumber(quotes, 'BG-2026-0131')).toBe(3);
    expect(nextRevisionNumber(quotes, 'BG-2026-0142')).toBe(1);
    expect(nextRevisionNumber(quotes, 'BG-2026-0999')).toBe(0);
  });

  it('mã hiển thị kèm "Bản sửa n"; bản gốc chỉ có mã', () => {
    expect(formatQuoteCode('BG-2026-0131', 2)).toBe('BG-2026-0131 · Bản sửa 2');
    expect(formatQuoteCode('BG-2026-0142', 0)).toBe('BG-2026-0142');
  });

  it('bản mới nhất là bản không bị thay', () => {
    expect(latestRevision(quotes, 'BG-2026-0131')?.revision).toBe(2);
  });

  it('chỉ Nháp chưa bị thay mới sửa được', () => {
    expect(isEditableStatus({ status: 'draft' })).toBe(true);
    expect(isEditableStatus({ status: 'draft', supersededById: 'x' })).toBe(false);
    expect(isEditableStatus({ status: 'sent' })).toBe(false);
  });
});

describe('Form thông tin đoàn (zod)', () => {
  const valid = {
    ...headerToFormValues(makeQuote([])),
    partnerName: 'Formosa Travel',
    tourName: 'Hà Nội – Hạ Long 3N2Đ',
  };

  it('nhận tỷ giá "26.000" và markup "15,5"', () => {
    const r = quoteHeaderSchema.safeParse({ ...valid, exchangeRate: '26.000', markupPct: '15,5' });
    expect(r.success && r.data.exchangeRate).toBe(26_000);
    expect(r.success && r.data.markupPct).toBe(15.5);
  });

  it('lỗi tiếng Việt dưới trường', () => {
    const r = quoteHeaderSchema.safeParse({ ...valid, partnerName: ' ', days: '0', exchangeRate: 'abc' });
    expect(r.success).toBe(false);
    const issues = r.success ? [] : r.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`);
    expect(issues).toContain('partnerName: Nhập tên đối tác');
    expect(issues).toContain('days: Ít nhất 1 ngày');
    expect(issues).toContain('exchangeRate: Tỷ giá là số nguyên');
  });

  it('số đêm không vượt số ngày; pax 0 được lưu nháp (chặn ở bước gửi)', () => {
    const r = quoteHeaderSchema.safeParse({ ...valid, days: '3', nights: '4' });
    expect(r.success ? [] : r.error.issues.map((i) => i.path[0])).toEqual(['nights']);
    expect(quoteHeaderSchema.safeParse({ ...valid, pax: '0' }).success).toBe(true);
  });

  it('kiểm từng trường để tính lại ngay', () => {
    expect(parseHeaderField('pax', '22')).toBe(22);
    expect(parseHeaderField('pax', '2,5')).toBeUndefined();
  });

  it('markup mặc định = giữa khoảng gợi ý của phân khúc', () => {
    expect(segmentDefaultMarkup({ markupMinPct: 12, markupMaxPct: 18 })).toBe(15);
    expect(segmentDefaultMarkup({ markupMinPct: 8, markupMaxPct: 12 })).toBe(10);
    expect(segmentDefaultMarkup({ markupMinPct: 15, markupMaxPct: 20 })).toBe(17.5);
  });
});

describe('Bản nháp làm việc', () => {
  const room = hotel('h1', 3_640_000, { rooms: 10, nights: 1, quantity: 10 });
  const quote = makeQuote([makeItem({ id: 'a', dayNo: 1 }), room, makeItem({ id: 'c', dayNo: 3 })]);

  it('sửa phòng khách sạn → SL = phòng × đêm; sửa sau thắng sửa trước', () => {
    const edits = mergeEdits(
      { header: { pax: 18 }, items: { h1: { rooms: 11 } } },
      { header: { pax: 22 }, items: { h1: { quotedUnitUsd: 150 } } },
    );
    const next = applyEdits(quote, edits);
    expect(next.pax).toBe(22);
    const h = next.items.find((i) => i.id === 'h1');
    expect(h?.quantity).toBe(11);
    expect(h?.quotedUnitUsd).toBe(150);
    expect(quote.pax).not.toBe(22);
  });

  it('không giảm số ngày khi ngày bị bỏ còn dịch vụ', () => {
    expect(daysWithItemsBeyond(quote.items, 2)).toEqual([3]);
    expect(daysWithItemsBeyond(quote.items, 3)).toEqual([]);
  });

  it('nhận ra dòng mới sau khi thêm', () => {
    const after = { items: [...quote.items, makeItem({ id: 'z' })] };
    expect(newItemIds(quote, after)).toEqual(['z']);
  });
});

describe('Địa danh & dải điểm đến', () => {
  it('minh hoạ theo thành phố nghỉ đêm; ngày tiễn sân bay → máy bay', () => {
    expect(artForDay('Hà Nội – Hạ Long')).toBe('halong');
    expect(artForDay('Đà Nẵng – Hội An')).toBe('hoian');
    expect(artForDay('Đà Nẵng – Tiễn sân bay')).toBe('airport');
    expect(artForDay('', 'Phú Quốc')).toBe('phuquoc');
    expect(artForDay('Ngày tự do')).toBe('generic');
  });

  it('dịch địa danh, giữ thứ tự; tên ngày còn chữ Việt chỉ giữ địa danh', () => {
    expect(translatePlaces('Vịnh Hạ Long – Hà Nội', 'en')).toBe('Halong Bay – Hanoi');
    expect(placesIn('Hà Nội – Hạ Long').map((p) => p.names.zh)).toEqual(['河内', '下龙']);
    expect(translateDayTitle('Đà Nẵng – Tiễn sân bay', undefined, 'en')).toBe('Da Nang');
    expect(translateDayTitle('', 'Hội An', 'zh')).toBe('会安');
  });
});

describe('Danh sách báo giá — lọc', () => {
  const rows = [
    {
      code: 'BG-1',
      partnerName: 'Formosa Travel',
      tourName: 'Hà Nội',
      departureDate: '2026-12-10',
      status: 'draft' as const,
    },
    {
      code: 'BG-2',
      partnerName: 'Seoul Holiday',
      tourName: 'Đà Nẵng',
      departureDate: '2027-01-05',
      status: 'sent' as const,
    },
  ];
  const none = { search: '', partner: '', from: '', to: '' } as const;

  it('tìm không dấu, lọc đối tác và khoảng khởi hành', () => {
    expect(normalizeSearch('Đà Nẵng')).toBe('da nang');
    expect(rows.filter((r) => matchesFilter(r, { ...none, search: 'da nang' })).map((r) => r.code)).toEqual([
      'BG-2',
    ]);
    expect(rows.filter((r) => matchesFilter(r, { ...none, partner: 'Formosa Travel' }))).toHaveLength(1);
    expect(rows.filter((r) => matchesFilter(r, { ...none, from: '2027-01-01' })).map((r) => r.code)).toEqual([
      'BG-2',
    ]);
  });

  it('đếm theo tab', () => {
    expect(countByStatus(rows)).toEqual({
      all: 2,
      draft: 1,
      sent: 1,
      under_review: 0,
      confirmed: 0,
      cancelled: 0,
    });
  });
});

describe('Ô sửa tại chỗ — số kiểu vi-VN', () => {
  it('phẩy thập phân, chấm hàng nghìn; "13.5" vẫn là 13,5', () => {
    expect(parseCellNumber('13,50', 2)).toBe(13.5);
    expect(parseCellNumber('1.250,5', 2)).toBe(1250.5);
    expect(parseCellNumber('13.5', 2)).toBe(13.5);
    expect(parseCellNumber('1.250', 0)).toBe(1250);
  });

  it('rỗng → null (về mặc định); chữ, số âm, số lẻ ở ô số nguyên → sai', () => {
    expect(parseCellNumber(' ', 2)).toBeNull();
    expect(parseCellNumber('abc', 2)).toBeUndefined();
    expect(parseCellNumber('-3', 0)).toBeUndefined();
    expect(parseCellNumber('2,5', 0)).toBeUndefined();
  });
});

describe('Dòng nhập tay (nguồn rủi ro)', () => {
  const base = {
    serviceType: 'restaurant' as const,
    source: 'pending_supplier' as const,
    supplierName: 'Nhà hàng Ngon',
    serviceName: 'Set trưa 12 US$',
    currency: 'USD' as const,
    net: '12,5',
    quantity: '21',
    hotelOption: 'B' as const,
    meals: ['D', 'L'] as ('B' | 'L' | 'D')[],
  };

  it('giá > 0 và số lượng nguyên dương; chuyển thành ManualItemInput', () => {
    expect(manualItemSchema.safeParse(base).success).toBe(true);
    expect(toManualInput(base, 3)).toMatchObject({
      dayNo: 3,
      net: 12.5,
      quantity: 21,
      hotelOption: undefined,
    });
    expect(toManualInput({ ...base, serviceType: 'hotel' }, 1).hotelOption).toBe('B');
    // UC-T03: bữa chuẩn hoá theo loại — suất ăn giữ trưa/tối (sắp lại), khách sạn chỉ nhận bữa sáng.
    expect(toManualInput(base, 3).meals).toEqual(['L', 'D']);
    expect(toManualInput({ ...base, serviceType: 'hotel' }, 1).meals).toEqual([]);
    expect(toManualInput({ ...base, serviceType: 'hotel', meals: ['B'] }, 1).meals).toEqual(['B']);
  });

  it('lỗi tiếng Việt khi giá 0 hoặc thiếu tên', () => {
    const r = manualItemSchema.safeParse({ ...base, net: '0', supplierName: '' });
    const messages = r.success ? [] : r.error.issues.map((i) => i.message);
    expect(messages).toEqual(expect.arrayContaining(['Giá phải là số lớn hơn 0', 'Nhập tên nhà cung cấp']));
  });
});

describe('Hiển thị % lãi gộp sát sàn', () => {
  it('11,96% với sàn 12% → "11,96%" (không làm tròn thành 12,0%)', () => {
    expect(formatMarginPct(11.96, 12)).toBe('11,96%');
    expect(formatMarginPct(11.9, 12)).toBe('11,9%');
    expect(formatMarginPct(12.04, 12)).toBe('12,0%');
    expect(formatMarginPct(11.96, null)).toBe('12,0%');
  });
});
