import { describe, expect, it } from 'vitest';
import { buildSeed } from '@/mocks/seed';
import { buildPricingContext } from '@/features/rules/utils/pricing-context';
import { computeQuotation } from './pricing';
import { buildPrintModel, type PrintLookups } from './print-content';
import { formatPrintDate, formatPrintMoney } from './print-format';
import { collectMissingTranslations, serviceLabel, tourLabel } from './print-translation';
import { makeItem, makeQuote } from './pricing.fixtures';

describe('Bản in — định dạng theo ngôn ngữ', () => {
  it('VI 507,50 US$ · EN và 中文 507.50 USD', () => {
    expect(formatPrintMoney(507.5, 'vi')).toBe('507,50 US$');
    expect(formatPrintMoney(507.5, 'en')).toBe('507.50 USD');
    expect(formatPrintMoney(1210, 'zh')).toBe('1,210.00 USD');
  });

  it('ngày dd/MM/yyyy, 中文 yyyy年M月d日', () => {
    expect(formatPrintDate('2026-12-10', 'en')).toBe('10/12/2026');
    expect(formatPrintDate('2026-12-10', 'zh')).toBe('2026年12月10日');
  });
});

describe('Bản in — thiếu bản dịch dùng tiếng Việt và được đếm', () => {
  const quote = makeQuote(
    [
      makeItem({ id: 'a', serviceItemId: 's1', serviceName: 'Ăn tối set menu', serviceNameEn: 'Set dinner' }),
      makeItem({ id: 'b', serviceItemId: 's1', serviceName: 'Ăn tối set menu', serviceNameEn: 'Set dinner' }),
      makeItem({ id: 'c', serviceItemId: 's2', serviceName: 'Cáp treo', serviceNameZh: '缆车' }),
      makeItem({ id: 'd', serviceItemId: 's3', serviceName: 'Xe 29 chỗ', dayNo: 2 }),
      makeItem({ id: 'e', serviceType: 'hotel', serviceName: 'Phòng Deluxe', supplierName: 'Mường Thanh' }),
    ],
    { tourName: 'Hanoi City Tour' },
  );

  it('VI không thiếu gì', () => {
    expect(collectMissingTranslations(quote, 'vi')).toEqual([]);
  });

  it('EN: dịch vụ thiếu tên EN đếm một lần mỗi dịch vụ; khách sạn (tên riêng) không tính', () => {
    const missing = collectMissingTranslations(quote, 'en');
    expect(missing.map((m) => m.label)).toEqual(['Cáp treo', 'Xe 29 chỗ']);
    expect(serviceLabel(quote.items[0], 'en')).toEqual({ text: 'Set dinner', missing: false });
    expect(serviceLabel(quote.items[3], 'en')).toEqual({ text: 'Xe 29 chỗ', missing: true });
  });

  it('中文: đếm cả tên tour còn chữ Việt', () => {
    const q = { ...quote, tourName: 'Hà Nội phố cổ 3N2Đ', days: 3, nights: 2 };
    expect(tourLabel(q, 'zh')).toEqual({ text: '河内 phố cổ 3天2晚', missing: true });
    expect(collectMissingTranslations(q, 'zh').map((m) => m.kind)).toEqual(['tour', 'service', 'service']);
  });

  it('tên tour chỉ gồm địa danh dịch đủ', () => {
    const q = { tourName: 'Hà Nội – Hạ Long – Đà Nẵng – Hội An 5N4Đ', days: 5, nights: 4 };
    expect(tourLabel(q, 'en')).toEqual({
      text: 'Hanoi – Halong – Da Nang – Hoi An, 5 days 4 nights',
      missing: false,
    });
  });
});

describe('Bản in BG-2026-0142 (Flow 3)', () => {
  const db = buildSeed();
  const quote = db.quotations.find((q) => q.code === 'BG-2026-0142');
  if (!quote) throw new Error('thiếu BG-2026-0142');
  const ctx = buildPricingContext({
    rules: db.rules,
    exceptions: db.exceptions,
    sharedRules: db.sharedRules,
    seasons: db.seasons,
    onDate: quote.departureDate,
  });
  const calc = computeQuotation(quote, ctx);
  const lookups: PrintLookups = {
    suppliers: new Map(db.suppliers.map((s) => [s.id, s])),
    stars: new Map(db.starTiers.map((t) => [t.id, t.stars])),
    regions: new Map(db.regions.map((r) => [r.id, r.name])),
    ownerName: 'Trần Thu Hà',
    today: '2026-10-06',
  };

  it('EN: giá theo phương án A/B, không lộ giá vốn hay lãi', () => {
    const model = buildPrintModel(quote, calc, 'en', lookups);
    const optionB = calc.options.find((o) => o.code === 'B')?.pricePerPaxUsd;
    expect(model.options.map((o) => [o.code, o.pricePerPaxUsd])).toEqual([
      ['A', 507.5],
      ['B', optionB],
    ]);
    expect(model.options[0].hotels).toContain('Furama Resort Danang');
    expect(model.preparedBy).toBe('Tran Thu Ha · Sales');
    expect(model.partner).toBe('Formosa Travel (Taiwan)');
    expect(model.days[4].heading).toBe('Day 5 · Da Nang');
    expect(model.days[4].art).toBe('airport');
    const text = JSON.stringify(model);
    expect(text).not.toMatch(/cost|margin|vốn|lãi/i);
  });

  it('thiếu bản dịch được đếm theo ngôn ngữ', () => {
    const en = buildPrintModel(quote, calc, 'en', lookups).missing.length;
    const zh = buildPrintModel(quote, calc, 'zh', lookups).missing.length;
    expect(zh).toBeGreaterThanOrEqual(en);
    expect(zh).toBeGreaterThan(0);
  });
});
