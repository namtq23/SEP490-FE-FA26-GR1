import { describe, expect, it } from 'vitest';
import { overlapsBand, percentDomain, thresholdLabelLayout } from './chart-scale';

describe('Nhãn ngưỡng ở lề phải ngoài vùng vẽ', () => {
  it('một dòng: cùng hàng với đường; nhãn trục % trùng chỗ bị ẩn, nhãn xa giữ nguyên', () => {
    const { baseline, band } = thresholdLabelLayout(150, 1, 14);
    expect(baseline).toBe(154);
    expect(overlapsBand(150, band)).toBe(true); // vạch 12% trùng sàn 12%
    expect(overlapsBand(158, band)).toBe(true);
    expect(overlapsBand(100, band)).toBe(false);
    expect(overlapsBand(200, band)).toBe(false);
  });

  it('hai dòng ("Mục tiêu" / "15%"): dòng trên chiếm thêm chỗ phía trên', () => {
    const { band } = thresholdLabelLayout(120, 2, 18);
    expect(band).toEqual([102, 126]);
    expect(overlapsBand(100, band)).toBe(true);
    expect(overlapsBand(85, band)).toBe(false);
  });

  it('sát mép trên: đẩy xuống để dòng đầu không ra ngoài khung', () => {
    const { baseline, band } = thresholdLabelLayout(20, 2, 18);
    expect(band[0]).toBeGreaterThanOrEqual(18 - 6);
    expect(baseline).toBe(34);
  });
});

describe('Miền trục %', () => {
  it('vạch chia nguyên: lãi gộp 13,4% và 11,9% với sàn 12% → 10–18%, sàn trùng vạch 12%', () => {
    const [lo, hi] = percentDomain([13.4, 11.9], 12);
    expect([lo, hi]).toEqual([10, 18]);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + (hi - lo) * t);
    expect(ticks.every(Number.isInteger)).toBe(true);
    expect(ticks).toContain(12);
  });

  it('vẫn bao điểm + ngưỡng; không có số → 0–20%', () => {
    expect(percentDomain([13.4], 12)).toEqual([11, 15]);
    expect(percentDomain([], null)).toEqual([0, 20]);
    expect(percentDomain([0.5], null)).toEqual([0, 4]);
  });
});
