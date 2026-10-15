import { describe, expect, it } from 'vitest';
import { kpiDelta, kpiValue } from './kpi-format';

describe('kpiValue', () => {
  it('null → "—" không đơn vị', () => {
    expect(kpiValue(null, 'usd')).toEqual({ text: '—' });
  });
  it('USD làm tròn kèm đơn vị nhỏ; số lẻ cố định khi yêu cầu', () => {
    expect(kpiValue(186_400.4, 'usd')).toEqual({ text: '186.400', unit: 'US$' });
    expect(kpiValue(68_420, 'usd', 2)).toEqual({ text: '68.420,00', unit: 'US$' });
  });
  it('phần trăm bỏ ",0" khi tròn', () => {
    expect(kpiValue(42, 'percent').text).toBe('42%');
    expect(kpiValue(14.2, 'percent').text).toBe('14,2%');
  });
});

describe('kpiDelta', () => {
  it('phần trăm → điểm; tiền → % thay đổi', () => {
    expect(kpiDelta(42, 38, 'percent')?.text).toBe('4 điểm so với kỳ trước');
    expect(kpiDelta(112.5, 100, 'usd')?.label).toBe('Tăng 12,5% so với kỳ trước');
  });
  it("better: 'down' — giảm là tốt", () => {
    expect(kpiDelta(20, 26, 'hours', 'down')?.tone).toBe('good');
    expect(kpiDelta(30, 26, 'hours', 'down')?.tone).toBe('bad');
  });
  it('không có kỳ trước hoặc giá trị null → không có chênh lệch', () => {
    expect(kpiDelta(5, undefined, 'count')).toBeNull();
    expect(kpiDelta(null, 3, 'count')).toBeNull();
  });
});
