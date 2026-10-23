import { describe, expect, it } from 'vitest';
import type { PriceSheetDetail } from '@/features/price-sheets/services/price-sheet-view.types';
import type { CellFlags } from '@/features/price-sheets/utils/cell-flags';
import { matrixColumns } from '@/features/price-sheets/utils/matrix-columns';
import { checkEffectiveRange, conflictItems, defaultEffectiveRange, formatWaiting } from './review';

describe('Màn duyệt', () => {
  const now = new Date('2026-10-05T04:12:00.000Z').getTime();

  it('thời gian chờ: phút · giờ phút · giờ · ngày', () => {
    expect(formatWaiting('2026-10-05T03:52:00.000Z', now)).toBe('20 phút');
    expect(formatWaiting('2026-10-05T03:05:00.000Z', now)).toBe('1 giờ 07 phút');
    expect(formatWaiting('2026-10-05T02:12:00.000Z', now)).toBe('2 giờ');
    expect(formatWaiting('2026-10-02T02:12:00.000Z', now)).toBe('3 ngày');
    expect(formatWaiting(undefined, now)).toBe('—');
  });

  it('hiệu lực mặc định = HĐ ∩ mùa; chỉ sửa trong khoảng đó', () => {
    const range = defaultEffectiveRange({
      contract: { validFrom: '2026-10-01', validTo: '2027-09-30' },
      season: { startDate: '2026-10-01', endDate: '2026-12-19' },
    } as PriceSheetDetail);
    expect(range).toEqual({ from: '2026-10-01', to: '2026-12-19' });
    expect(checkEffectiveRange('2026-10-01', '2026-12-19', range!)).toEqual({ ok: true });
    expect(checkEffectiveRange('2026-09-30', '2026-12-19', range!).ok).toBe(false);
    expect(checkEffectiveRange('2026-11-01', '2026-10-31', range!)).toEqual({
      ok: false,
      message: 'Ngày kết thúc phải sau ngày bắt đầu',
    });
  });

  it('danh sách ô lệch cho banner, theo thứ tự đọc', () => {
    const detail = {
      items: [{ id: 'osu', name: 'Ocean Suite' }],
      segments: [
        { id: 'ea', name: 'Đông Á' },
        { id: 'eu', name: 'Âu–Mỹ–Úc' },
      ],
      previous: { season: { name: 'Thu–Đông 2025' } },
    } as unknown as PriceSheetDetail;
    const flags = new Map<string, CellFlags>([
      ['osu:eu', { deviation: { pct: 24, previousNet: 6_653_000 } }],
      ['osu:ea', { flagged: true }],
    ]);
    // Lưới tách GC | Offer → Âu–Mỹ–Úc bắt đầu ở cột 2; cờ lệch của cả ô nên chỉ đếm một lần.
    expect(conflictItems(detail, matrixColumns(detail.segments), flags)).toEqual([
      { key: 'osu:eu', row: 0, col: 2, label: 'Ocean Suite × Âu–Mỹ–Úc', text: '+24% so với Thu–Đông 2025' },
    ]);
  });
});
