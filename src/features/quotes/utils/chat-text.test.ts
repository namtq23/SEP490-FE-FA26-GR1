import { describe, expect, it } from 'vitest';
import { buildSeed } from '@/mocks/seed';
import { buildPricingContext } from '@/features/rules/utils/pricing-context';
import { buildChatText } from './chat-text';
import { computeTierTable } from './pax-tiers';
import { computeQuotation } from './pricing';
import { buildPrintModel, type PrintLookups } from './print-content';
import { customerOptionLabel } from './print-options';

const db = buildSeed();
const quote = db.quotations.find((q) => q.code === 'BG-2026-0142')!;
const ctx = buildPricingContext({
  rules: db.rules,
  exceptions: db.exceptions,
  sharedRules: db.sharedRules,
  seasons: db.seasons,
  onDate: quote.departureDate,
});
const calc = computeQuotation(quote, ctx);
const tiers = computeTierTable(quote, ctx, {}, '2026-10-06T08:00:00.000Z');
const lookups: PrintLookups = {
  suppliers: new Map(db.suppliers.map((s) => [s.id, s])),
  stars: new Map(db.starTiers.map((t) => [t.id, t.stars])),
  regions: new Map(db.regions.map((r) => [r.id, r.name])),
  ownerName: 'Trần Thu Hà',
  today: '2026-10-06',
};
const COST_WORDS = /cost|margin|vốn|lãi|net\b|成本|利润|毛利/i;

function text(
  lang: 'vi' | 'en' | 'zh',
  withTiers: boolean,
  detail: 'price' | 'itinerary' | 'services' = 'services',
) {
  const model = buildPrintModel(quote, calc, lang, lookups, {
    options: ['A', 'B'],
    detail,
    tiers: withTiers ? tiers : null,
  });
  return buildChatText({ model, code: 'BG-2026-0142', lang, departureDate: quote.departureDate });
}

describe('Sao chép cho WeChat/Zalo (CAP-24)', () => {
  it('EN: tiêu đề, 1 dòng/ngày, giá phương án × bậc, PT đơn, hiệu lực — định dạng 507.50 USD', () => {
    const out = text('en', true);
    const lines = out.split('\n');
    expect(lines[0]).toBe('QUOTATION BG-2026-0142 · Hanoi – Halong – Da Nang – Hoi An, 5 days 4 nights');
    expect(lines[1]).toBe('Formosa Travel (Taiwan) · 10/12/2026 – 14/12/2026 · 20 pax + 1 FOC (tour leader)');
    expect(lines.filter((l) => /^D\d /.test(l))).toHaveLength(5);
    expect(out).toContain('D3 12/12 Halong – Da Nang: Da Nang Airport – Ba Na Hills – city;');
    expect(out).toContain('Option A · Furama\n- 10–14 pax:');
    expect(out).toMatch(/Overnight: Furama Resort Danang 5★ \(Option A\) or Novotel/);
    expect(out).toContain('- 20–24 pax: 507.50 USD/pax');
    expect(out).toMatch(/Single supplement: A \d+\.\d{2} USD\/pax · B /);
    expect(out).toContain('Valid until: 05/11/2026');
    expect(out).not.toMatch(COST_WORDS);
  });

  it('中文 và VI: định dạng số theo ngôn ngữ, không lộ giá vốn/lãi', () => {
    const zh = text('zh', true);
    expect(zh).toContain('第1天 12月10日');
    expect(zh).toContain('20–24人: 507.50 USD/人');
    expect(zh).not.toMatch(COST_WORDS);
    const vi = text('vi', false, 'price');
    expect(vi).toContain('Phương án A · Furama: 507,50 US$/khách');
    expect(vi).not.toContain('Lịch trình:');
    expect(vi).not.toMatch(COST_WORDS);
  });

  it('E1-06: báo giá API — phụ thu ghi "đã gồm trong giá", không ghi /khách', () => {
    const model = buildPrintModel(quote, calc, 'vi', lookups, { options: ['A', 'B'], detail: 'price', tiers: null });
    const included = { ...model, singleSupplementIncluded: true };
    included.options = included.options.map((o) => ({ ...o, singleSupplementUsd: 207 }));
    const out = buildChatText({ model: included, code: 'BG-1', lang: 'vi', departureDate: quote.departureDate });
    expect(out).toContain('Phụ thu phòng đơn (đã gồm trong giá): 207,00 US$');
    expect(out).not.toMatch(/Phụ thu phòng đơn[^\n]*\/khách/);
  });

  it('E1-06: A có phụ thu, B bằng 0 → ghi theo từng mã, không để 207 trông như áp cho cả hai', () => {
    const model = buildPrintModel(quote, calc, 'vi', lookups, { options: ['A', 'B'], detail: 'price', tiers: null });
    const mixed = {
      ...model,
      singleSupplementIncluded: true,
      options: model.options.map((o) => ({ ...o, singleSupplementUsd: o.code === 'A' ? 207 : 0 })),
    };
    const out = buildChatText({ model: mixed, code: 'BG-1', lang: 'vi', departureDate: quote.departureDate });
    expect(out).toContain('Phụ thu phòng đơn (đã gồm trong giá): A 207,00 US$ · B 0,00 US$');
  });

  it('tên phương án: VI luôn in, EN/中文 bỏ tên còn chữ Việt', () => {
    expect(customerOptionLabel('B', '4★ trung tâm', 'vi')).toBe('Phương án B · 4★ trung tâm');
    expect(customerOptionLabel('B', '4★ trung tâm', 'en')).toBe('Option B');
    expect(customerOptionLabel('B', '4★ city centre', 'en')).toBe('Option B · 4★ city centre');
  });
});
