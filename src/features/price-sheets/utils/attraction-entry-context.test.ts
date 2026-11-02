import { describe, it, expect } from 'vitest';
import type { Season } from '@/features/settings/services/catalog.types';
import {
  attractionPeriod,
  selectionForPrice,
  contractPeriodError,
  ANNUAL,
  NO_CONTRACT,
  LEGACY_PERIOD,
} from './attraction-entry-context';
const season: Season = {
  id: '5',
  code: 'HOLIDAY',
  name: 'Mùa lễ',
  startDate: '2026-12-20',
  endDate: '2027-01-05',
  type: 'holiday',
  priority: 5,
  defaultSurchargePct: 0,
};
describe('Mùa và hợp đồng cảnh điểm', () => {
  it('lấy đúng thời hạn mùa kể cả mùa qua hai năm', () =>
    expect(attractionPeriod({ contractId: NO_CONTRACT, seasonId: '5', year: '2026' }, [season])).toEqual({
      from: '2026-12-20',
      to: '2027-01-05',
    }));
  it('quanh năm là năm đã chọn, không phải một mùa giả', () =>
    expect(attractionPeriod({ contractId: NO_CONTRACT, seasonId: ANNUAL, year: '2028' }, [])).toEqual({
      from: '2028-01-01',
      to: '2028-12-31',
    }));
  it('không dùng mùa đã ngừng, mùa không tồn tại hoặc năm rỗng', () => {
    expect(
      attractionPeriod({ contractId: NO_CONTRACT, seasonId: '5', year: '2026' }, [
        { ...season, disabled: true },
      ]),
    ).toBeNull();
    expect(
      attractionPeriod({ contractId: NO_CONTRACT, seasonId: 'missing', year: '2026' }, [season]),
    ).toBeNull();
    expect(attractionPeriod({ contractId: NO_CONTRACT, seasonId: ANNUAL, year: '' }, [])).toBeNull();
  });
  it('giữ thời hạn dữ liệu cũ, không đổi nhãn một khoảng ngắn thành quanh năm', () => {
    const old = { priceContractId: null, seasonId: null, validFrom: '2026-10-01', validTo: '2026-12-31' };
    const selection = selectionForPrice(old);
    expect(selection.seasonId).toBe(LEGACY_PERIOD);
    expect(attractionPeriod(selection, [], { from: old.validFrom, to: old.validTo })).toEqual({
      from: old.validFrom,
      to: old.validTo,
    });
  });
  it('không cắt ngầm mùa khi hợp đồng ngắn hơn; không bắt hợp đồng nếu đã chọn không có', () => {
    const period = { from: season.startDate, to: season.endDate };
    const contract = { validFrom: '2026-01-01', validTo: '2026-12-31', negotiating: false };
    expect(contractPeriodError(contract, { contractId: '1', seasonId: '5', year: '2026' }, period)).toContain(
      'vượt hiệu lực',
    );
    expect(
      contractPeriodError(undefined, { contractId: NO_CONTRACT, seasonId: '5', year: '2026' }, period),
    ).toBeNull();
  });
});
