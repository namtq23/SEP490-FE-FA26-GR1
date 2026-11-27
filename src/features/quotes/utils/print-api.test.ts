import { describe, expect, it } from 'vitest';
import type { BackendQuotationDetail, BackendQuotationItem } from '../services/quotation-detail.api';
import type { TierRow } from './pax-tiers';
import { apiOptionChoices, buildApiPrintModel, exportBlockReason } from './print-api';

const ctx = { ownerName: 'Nguyễn Văn Sale', today: '2026-11-22' };

function item(over: Partial<BackendQuotationItem>): BackendQuotationItem {
  return {
    id: 1,
    itemOrder: 1,
    name: 'Ăn trưa trên tàu',
    description: null,
    quantity: 31,
    unit: 'PAX',
    occurrenceCount: 1,
    supplierFocQuantity: 0,
    costQuantity: 31,
    saleQuantity: 30,
    costUnitPrice: 777,
    unitPrice: 20,
    costTotalAmount: 24087,
    totalAmount: 600,
    priceSource: 'REPOSITORY',
    isApplied: true,
    optionIds: [],
    dayNumber: 2,
    serviceCategory: 'DINING',
    supplierId: 5,
    supplierName: 'Nhà hàng Hạ Long',
    ...over,
  };
}

const hotelA = item({
  id: 10,
  itemOrder: 5,
  name: 'Sea Pearl · Deluxe',
  nameEn: 'Sea Pearl Ha Long · Deluxe',
  serviceCategory: 'ACCOMMODATION',
  supplierName: 'Sea Pearl Hạ Long',
  supplierNameEn: 'Sea Pearl Ha Long',
  occurrenceCount: 2,
  tourItemId: 100,
  dayNumber: 1,
});
const hotelB = item({
  ...hotelA,
  id: 11,
  name: 'Mường Thanh · Deluxe',
  nameEn: null,
  supplierName: 'Mường Thanh Hạ Long',
  supplierNameEn: null,
});
const lunch = item({ id: 12, itemOrder: 6, nameEn: null, nameZh: '游船午餐' });

const optionA = {
  id: 1,
  code: 'A',
  name: '',
  isSelected: true,
  itemIds: [10, 12],
  totalCostAmount: 1,
  totalAmount: 1,
  pricePerPerson: 171.43,
};

function detail(over: Partial<BackendQuotationDetail> = {}): BackendQuotationDetail {
  return {
    id: 7,
    quotationNumber: 'BG-20261122-0001',
    versionNumber: 1,
    status: 'DRAFT',
    tourName: 'Hà Nội – Hạ Long 3N2Đ',
    partnerName: 'Seoul Travel',
    marketSegmentId: 1,
    createdBy: 3,
    startDate: '2027-01-22',
    endDate: '2027-01-24',
    payingGuestCount: 30,
    focGuestCount: 1,
    currencyCode: 'USD',
    exchangeRateBaseCurrency: 'USD',
    exchangeRate: 1,
    markupPercent: 12,
    isNoShopping: true,
    totalCostAmount: 99999,
    totalAmount: 5000,
    pricePerPerson: 171.43,
    singleRoomSupplement: 25,
    createdAt: '2026-11-20T00:00:00Z',
    sentAt: null,
    confirmedAt: null,
    cancelledAt: null,
    cancelReason: null,
    validUntil: '2026-12-22',
    itinerary: [
      { dayNumber: 1, title: 'Hà Nội – Hạ Long', description: null },
      { dayNumber: 2, title: 'Vịnh Hạ Long', description: null },
    ],
    items: [hotelA, lunch],
    options: [optionA],
    dailyTotals: [],
    paxTiers: [],
    terms: [],
    ...over,
  };
}

describe('buildApiPrintModel — song ngữ', () => {
  it('VI in tên gốc, không có mục thiếu bản dịch', () => {
    const m = buildApiPrintModel(detail(), 'vi', ctx);
    expect(m.days[1].services).toEqual(['Ăn trưa trên tàu']);
    expect(m.days[0].overnight).toBe('Nghỉ đêm: Sea Pearl Hạ Long');
    expect(m.missing).toEqual([]);
  });

  it('EN: dịch vụ thiếu tên EN in tiếng Việt và được liệt kê; tên NCC có bản EN', () => {
    const m = buildApiPrintModel(detail(), 'en', ctx);
    expect(m.days[0].overnight).toBe('Overnight: Sea Pearl Ha Long');
    expect(m.days[1].services).toEqual(['Ăn trưa trên tàu']);
    expect(m.missing.filter((x) => x.kind === 'service').map((x) => x.label)).toEqual(['Ăn trưa trên tàu']);
  });

  it('中文: dịch vụ có tên 中文 thì không báo thiếu', () => {
    const m = buildApiPrintModel(detail(), 'zh', ctx);
    expect(m.days[1].services).toEqual(['游船午餐']);
    expect(m.missing.filter((x) => x.kind === 'service')).toEqual([]);
  });

  it('khách sạn thiếu tên EN: bỏ dấu tên tiếng Việt, không tính là thiếu', () => {
    const d = detail({ items: [hotelB, lunch], options: [{ ...optionA, itemIds: [11, 12] }] });
    const m = buildApiPrintModel(d, 'en', ctx);
    expect(m.days[0].overnight).toBe('Overnight: Muong Thanh Halong');
    expect(m.missing.some((x) => x.label.includes('Mường'))).toBe(false);
  });

  it('hai phương án khác khách sạn: ghi rõ theo phương án', () => {
    const d = detail({
      items: [hotelA, hotelB, lunch],
      options: [
        { ...optionA, name: '4★' },
        { ...optionA, id: 2, code: 'B', isSelected: false, itemIds: [11, 12], pricePerPerson: 160 },
      ],
    });
    const m = buildApiPrintModel(d, 'en', ctx);
    expect(m.options.map((o) => o.pricePerPaxUsd)).toEqual([171.43, 160]);
    expect(m.days[0].overnight).toBe(
      'Overnight: Sea Pearl Ha Long (Option A) or Muong Thanh Halong (Option B)',
    );
    expect(m.options[0].highlights).toEqual(['Sea Pearl Ha Long · 2 nights']);
    const onlyB = buildApiPrintModel(d, 'en', ctx, { options: ['B'] });
    expect(onlyB.options.map((o) => o.code)).toEqual(['B']);
    expect(onlyB.days[0].overnight).toBe('Overnight: Muong Thanh Halong');
  });

  it('không rò giá vốn, lãi hay markup vào bản gửi khách', () => {
    const json = JSON.stringify(buildApiPrintModel(detail(), 'en', ctx));
    expect(json).not.toContain('777');
    expect(json).not.toContain('99999');
    expect(json).not.toMatch(/margin|markup|cost/i);
  });

  it('có bảng bậc thì in cột theo bậc', () => {
    const rows: TierRow[] = [
      {
        tier: { min: 10, max: 14 },
        paying: 10,
        foc: 0,
        cells: [{ code: 'A', pricePerPaxUsd: 190, marginPct: 12, belowFloor: false }],
        notes: [],
      },
      {
        tier: { min: 15, max: 19 },
        paying: 15,
        foc: 1,
        cells: [{ code: 'A', pricePerPaxUsd: 175, marginPct: 12, belowFloor: false }],
        notes: [],
      },
    ];
    const m = buildApiPrintModel(detail(), 'en', ctx, { tiers: rows, focPerPaying: 15 });
    expect(m.tierColumns).toHaveLength(2);
    expect(m.options[0].tierPrices).toEqual([190, 175]);
    expect(JSON.stringify(m)).not.toContain('marginPct');
  });

  it('báo giá còn dòng chờ giá: có dòng BẢN NHÁP và loại phương án chưa đủ giá', () => {
    const d = detail({ unpricedItemIds: [12] });
    expect(buildApiPrintModel(d, 'en', ctx).draftNotice).toMatch(/DRAFT/);
    expect(apiOptionChoices(d)).toEqual([]);
  });

  it('điều khoản theo ngôn ngữ nếu có (luôn giữ dòng hiệu lực), không thì dùng điều khoản chuẩn của bản in', () => {
    const d = detail({ terms: [{ termType: 'GENERAL', content: 'Pay 50% deposit.', languageCode: 'en' }] });
    const terms = buildApiPrintModel(d, 'en', ctx).terms;
    expect(terms).toHaveLength(2);
    expect(terms[0]).toMatch(/^Valid until/);
    expect(terms[1]).toBe('Pay 50% deposit.');
    expect(buildApiPrintModel(d, 'vi', ctx).terms.length).toBeGreaterThan(0);
  });

  it('#176: Sale thêm "đã bao gồm VAT" và thay danh sách không bao gồm', () => {
    const d = detail({
      terms: [
        { termType: 'INCLUSION', content: 'Đã bao gồm VAT', languageCode: 'vi' },
        { termType: 'EXCLUSION', content: 'Tiền tip HDV', languageCode: 'vi' },
      ],
    });
    const model = buildApiPrintModel(d, 'vi', ctx);
    expect(model.included.at(-1)).toBe('Đã bao gồm VAT');
    expect(model.notIncluded).toEqual(['Tiền tip HDV']);
  });

  it('#175: lựa chọn tương đương in "X hoặc Y hoặc tương đương" (EN bỏ dấu tên riêng)', () => {
    const d = detail({ items: [{ ...hotelA, alternatives: ['Novotel Hạ Long', 'Wyndham'] }, lunch] });
    const vi = buildApiPrintModel(d, 'vi', ctx).days.find((x) => x.dayNo === 1)!;
    expect(vi.services.join(' ')).toContain(
      'Sea Pearl Hạ Long hoặc Novotel Hạ Long hoặc Wyndham hoặc tương đương',
    );
    const en = buildApiPrintModel(d, 'en', ctx).days.find((x) => x.dayNo === 1)!;
    expect(en.services.join(' ')).toContain('Sea Pearl Ha Long or Novotel Halong or Wyndham or similar');
  });

  it('#176: hai phương án → ghép khách sạn A/B cùng đêm và bảng khác biệt có giá', () => {
    // Khách sạn thêm tay (không có tourItemId) vẫn phải ghép cặp theo ngày + loại dịch vụ.
    const a = { ...hotelA, tourItemId: null };
    const b = { ...hotelB, tourItemId: null };
    const d = detail({
      items: [a, b, lunch],
      options: [
        { ...optionA, name: 'Tiêu chuẩn', itemIds: [10, 12] },
        {
          ...optionA,
          id: 2,
          code: 'B',
          name: 'Cao cấp',
          isSelected: false,
          itemIds: [11, 12],
          pricePerPerson: 200,
        },
      ],
    });
    const model = buildApiPrintModel(d, 'vi', ctx);
    const day1 = model.days.find((x) => x.dayNo === 1)!;
    expect(day1.services.filter((x) => x.includes('Sea Pearl') || x.includes('Mường Thanh'))).toHaveLength(1);
    expect(day1.services.join(' ')).toMatch(/Sea Pearl.*\(Phương án A\) hoặc Mường Thanh.*\(Phương án B\)/);
    expect(model.optionDiff).toEqual([
      { day: 'Ngày 1', item: 'Khách sạn', cells: ['Sea Pearl Hạ Long', 'Mường Thanh Hạ Long'] },
    ]);
  });
});

describe('UC-Q05 / E1-06: phụ thu phòng đơn trên bản gửi khách', () => {
  // A: Sea Pearl 2 phòng đơn → 92; B: Mường Thanh 1 phòng đơn → 50. Bữa trưa dùng chung, không phụ thu.
  const singlesA = { ...hotelA, singleRoomCount: 2, singleSupplementTotal: 92 };
  const singlesB = { ...hotelB, singleRoomCount: 1, singleSupplementTotal: 50 };
  const optionB = { ...optionA, id: 2, code: 'B', isSelected: false, itemIds: [11, 12] };
  const twoOptions = (over: Partial<BackendQuotationDetail> = {}) =>
    detail({ items: [singlesA, singlesB, lunch], options: [optionA, optionB], ...over });

  it('bản nháp: cộng phụ thu từ các dòng theo từng phương án, đã gồm trong giá, bỏ khỏi "Không bao gồm"', () => {
    const m = buildApiPrintModel(twoOptions({ singleRoomSupplement: null }), 'vi', ctx);
    expect(m.singleSupplementIncluded).toBe(true);
    expect(m.singleSupplementUsd).toBe(92);
    expect(Object.fromEntries(m.options.map((o) => [o.code, o.singleSupplementUsd]))).toEqual({
      A: 92,
      B: 50,
    });
    expect(m.notIncluded).not.toContain('Phụ thu phòng đơn');
  });

  it('không chờ API tính giá và không dùng số cấp báo giá cũ (nhập tay trước đây)', () => {
    const m = buildApiPrintModel(twoOptions({ singleRoomSupplement: 25 }), 'en', {
      ...ctx,
      singleSupplement: 999,
    });
    expect(m.options.map((o) => o.singleSupplementUsd)).toEqual([92, 50]);
    expect(m.notIncluded).not.toContain('Single room supplement');
  });

  it('bản đã gửi theo 0045: phương án B không nhận số của A', () => {
    const sent = twoOptions({ singleRoomSupplement: 92, sentAt: '2026-11-26T00:00:00Z' });
    const m = buildApiPrintModel(sent, 'vi', { ...ctx, singleSupplement: 92 });
    expect(m.options.find((o) => o.code === 'B')!.singleSupplementUsd).toBe(50);
  });

  it('không có phòng đơn nào → 0, không còn mục phụ thu', () => {
    const m = buildApiPrintModel(detail({ singleRoomSupplement: 25 }), 'en', ctx);
    expect(m.singleSupplementUsd).toBe(0);
  });

  it('bản đã gửi trước 0045 (không dòng nào có phòng đơn): mức cho một khách đã lưu, nhãn cũ', () => {
    const sent = detail({ singleRoomSupplement: 44.8, sentAt: '2026-11-20T00:00:00Z' });
    const m = buildApiPrintModel(sent, 'vi', { ...ctx, singleSupplement: 44.8 });
    expect(m.singleSupplementIncluded).toBe(false);
    expect(m.singleSupplementUsd).toBe(44.8);
    expect(m.notIncluded).toContain('Phụ thu phòng đơn');
  });
});

describe('UC-T04: khu vực và số đêm của ngày trên bản gửi khách', () => {
  const withPlace = (areaName: string | null, nights: number) =>
    detail({
      itinerary: [
        {
          dayNumber: 1,
          title: 'Hà Nội – Hạ Long',
          description: null,
          administrativeAreaId: 1,
          areaName,
          nights,
        },
        { dayNumber: 2, title: 'Vịnh Hạ Long', description: null },
      ],
    });

  it('có khách sạn: "Nghỉ đêm tại <khu vực>: <khách sạn>"', () => {
    const m = buildApiPrintModel(withPlace('Hạ Long', 1), 'vi', ctx);
    expect(m.days[0].overnight).toBe('Nghỉ đêm tại Hạ Long: Sea Pearl Hạ Long');
    expect(buildApiPrintModel(withPlace('Hạ Long', 1), 'en', ctx).days[0].overnight).toMatch(
      /^Overnight in .+: Sea Pearl Ha Long$/,
    );
    expect(buildApiPrintModel(withPlace('Hạ Long', 1), 'zh', ctx).days[0].overnight).toMatch(/^住宿于.+: /);
  });

  it('nghỉ đêm ở khu vực nhưng chưa có khách sạn: vẫn in "Nghỉ đêm tại …"', () => {
    const d = { ...withPlace('Hà Nội', 1), items: [lunch], options: [{ ...optionA, itemIds: [12] }] };
    expect(buildApiPrintModel(d, 'vi', ctx).days[0].overnight).toBe('Nghỉ đêm tại Hà Nội');
  });

  it('không nghỉ đêm hoặc chưa chọn khu vực thì giữ cách in cũ', () => {
    expect(buildApiPrintModel(withPlace('Hạ Long', 0), 'vi', ctx).days[0].overnight).toBe(
      'Nghỉ đêm: Sea Pearl Hạ Long',
    );
    expect(buildApiPrintModel(withPlace(null, 1), 'vi', ctx).days[0].overnight).toBe(
      'Nghỉ đêm: Sea Pearl Hạ Long',
    );
    expect(buildApiPrintModel(detail(), 'vi', ctx).days[0].overnight).toBe('Nghỉ đêm: Sea Pearl Hạ Long');
  });
});

describe('UC-T03: bữa ăn trên bản gửi khách', () => {
  const breakfastHotel = { ...hotelA, meals: ['B'] };
  const lunchDinner = { ...lunch, meals: ['L', 'D'], dayNumber: 2 };
  const withMeals = () =>
    detail({ items: [breakfastHotel, lunchDinner], options: [{ ...optionA, itemIds: [10, 12] }] });

  it('gom bữa theo ngày: ăn sáng khách sạn các ngày sau đêm nghỉ + bữa nhà hàng', () => {
    const m = buildApiPrintModel(withMeals(), 'vi', ctx);
    // Ngày 1 nhận phòng (ở 2 đêm): chưa có bữa. Ngày 2: sáng (khách sạn) + trưa, tối (nhà hàng).
    expect(m.days[0].meals).toBeUndefined();
    expect(m.days[1].meals).toBe('Bữa ăn: Sáng · Trưa · Tối');
  });

  it('in đúng ngôn ngữ', () => {
    expect(buildApiPrintModel(withMeals(), 'en', ctx).days[1].meals).toBe('Meals: B · L · D');
    expect(buildApiPrintModel(withMeals(), 'zh', ctx).days[1].meals).toBe('餐食：早 · 午 · 晚');
  });

  it('không có bữa nào được đánh dấu thì không in dòng bữa ăn', () => {
    expect(buildApiPrintModel(detail(), 'vi', ctx).days.every((d) => d.meals === undefined)).toBe(true);
  });
});

describe('xuất khi không phải USD', () => {
  it('chặn nếu không quy đổi được về USD', () => {
    const d = detail({ currencyCode: 'VND', exchangeRateBaseCurrency: 'VND' });
    expect(exportBlockReason(d)).toMatch(/USD/);
    expect(apiOptionChoices(d)).toEqual([]);
  });
});
