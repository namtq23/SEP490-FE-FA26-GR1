import { describe, expect, it } from 'vitest';
import { computeQuotation } from '@/features/quotes/utils/pricing';
import { buildPricingContext } from '@/features/rules/utils/pricing-context';
import { contractStatus } from '@/features/suppliers/utils/contract-status';
import { buildSeed } from './index';

const db = buildSeed();
const TODAY = '2026-10-06';

describe('Seed — phủ đủ trạng thái để demo (mock-data.md)', () => {
  it('bảng giá ở mọi trạng thái', () => {
    const statuses = new Set(db.priceSheets.map((s) => s.status));
    expect([...statuses].sort()).toEqual(['approved', 'draft', 'expired', 'pending', 'returned']);
    const returned = db.priceSheets.find((s) => s.status === 'returned');
    expect(returned?.returnInfo?.flaggedCellIds.length).toBeGreaterThan(0);
  });

  it('Furama Thu–Đông 2026 chưa có bảng giá (Flow 1), Thu–Đông 2025 Hết hiệu lực để sao chép', () => {
    expect(db.priceSheets.some((s) => s.supplierId === 'sup-furama' && s.seasonId === 'ss-td26')).toBe(false);
    const td25 = db.priceSheets.find((s) => s.id === 'sh-furama-td25');
    expect(td25?.status).toBe('expired');
    const deluxe = db.priceCells.find(
      (c) =>
        c.sheetId === 'sh-furama-td25' &&
        c.serviceItemId === 'svc-furama-dlx' &&
        c.segmentId === 'seg-east-asia',
    );
    expect(deluxe?.offerPrice).toBe(3_250_000); // +12% → 3.640.000
  });

  it('HĐ: ≥1 sắp hết hạn, ≥1 đang đàm phán, có HĐ hết hạn', () => {
    const statuses = db.contracts.map((c) => contractStatus(c, TODAY));
    expect(statuses.filter((s) => s === 'expiring').length).toBeGreaterThanOrEqual(2);
    expect(statuses).toContain('negotiating');
    expect(statuses).toContain('expired');
  });

  it('≥9 khách sạn, ≥3 ở Đà Nẵng; ≥2 nhà xe ≥6 tuyến; ≥3 nhà hàng; ≥4 điểm tham quan; visa', () => {
    const hotels = db.suppliers.filter((s) => s.type === 'hotel');
    expect(hotels.length).toBeGreaterThanOrEqual(9);
    expect(hotels.filter((s) => s.regionId === 'rg-dn').length).toBeGreaterThanOrEqual(3);
    expect(db.suppliers.filter((s) => s.type === 'vehicle').length).toBeGreaterThanOrEqual(2);
    expect(db.serviceItems.filter((i) => i.type === 'vehicle').length).toBeGreaterThanOrEqual(6);
    expect(db.suppliers.filter((s) => s.type === 'restaurant').length).toBeGreaterThanOrEqual(3);
    expect(db.suppliers.filter((s) => s.type === 'attraction').length).toBeGreaterThanOrEqual(4);
    expect(db.serviceItems.filter((i) => i.type === 'visa').length).toBeGreaterThanOrEqual(2);
  });

  it('báo giá ≥6 ở mọi trạng thái; báo giá đã gửi có tổng chốt', () => {
    expect(db.quotations.length).toBeGreaterThanOrEqual(6);
    expect(new Set(db.quotations.map((q) => q.status))).toEqual(
      new Set(['draft', 'sent', 'confirmed', 'cancelled']),
    );
    db.quotations.filter((q) => q.sentAt).forEach((q) => expect(q.totalsSnapshot).toBeDefined());
  });

  it('mọi tham chiếu id đều tồn tại', () => {
    const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
    const suppliers = ids(db.suppliers);
    const users = ids(db.users);
    db.serviceItems.forEach((i) => expect(suppliers.has(i.supplierId)).toBe(true));
    db.contracts.forEach((c) => expect(suppliers.has(c.supplierId)).toBe(true));
    db.priceSheets.forEach((s) => expect(users.has(s.createdBy)).toBe(true));
    db.quotations.forEach((q) => expect(users.has(q.ownerId)).toBe(true));
    db.notifications.forEach((n) => expect(n.recipientId !== undefined && users.has(n.recipientId)).toBe(true));
  });
});

describe('Seed — BG-2026-0142 khớp Flow 3', () => {
  const quote = db.quotations.find((q) => q.code === 'BG-2026-0142')!;
  const ctx = buildPricingContext({
    rules: db.rules,
    exceptions: db.exceptions,
    sharedRules: db.sharedRules,
    seasons: db.seasons,
    onDate: quote.departureDate,
  });
  const calc = computeQuotation(quote, ctx);

  it('Formosa Travel 20 + 1 FOC, khởi hành 10/12/2026, tỷ giá 26.000', () => {
    expect(quote).toMatchObject({
      partnerName: 'Formosa Travel',
      pax: 20,
      groupFoc: 1,
      departureDate: '2026-12-10',
      exchangeRate: 26_000,
    });
  });

  it('giá bán 507,50 US$/pax, lãi gộp 11,9% dưới sàn 12%, cần +0,46 US$/pax', () => {
    expect(calc.totals.totalRevenueUsd).toBe(10_150);
    expect(calc.totals.pricePerPaxUsd).toBe(507.5);
    expect(calc.totals.marginPct).toBeGreaterThan(11.85);
    expect(calc.totals.marginPct).toBeLessThan(11.95);
    expect(calc.floorGapPerPaxUsd).toBe(0.46);
    expect(calc.warnings[0].message).toBe('Lãi gộp 11,9% — dưới sàn 12%');
    expect(calc.totals.singleSupplementPerPaxUsd).toBeCloseTo(145, 0);
  });

  it('phụ thu cuối tuần trên Furama đêm thứ 7 12/12: 140,00 → 161,00', () => {
    const furama = quote.items.find((i) => i.dayNo === 3 && i.supplierId === 'sup-furama')!;
    const adj = calc.items.find((c) => c.itemId === furama.id)!.adjustments[0];
    expect(adj).toMatchObject({ unitBeforeUsd: 140, unitAfterUsd: 161, basis: 'đêm Thứ Bảy 12/12' });
  });

  it('2 phương án khách sạn hợp lệ; Mường Thanh Hạ Long hết hiệu lực trước ngày dùng', () => {
    expect(calc.validOptionCount).toBe(2);
    expect(calc.canSend).toBe(true);
    const flag = calc.warnings.find((w) => w.code === 'line_flag');
    expect(flag?.detail).toBe('HĐ MTL-2026-03 hết hạn 31/10/2026, ngày dùng 11/12/2026');
  });
});
