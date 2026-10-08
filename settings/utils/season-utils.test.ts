import { describe, expect, it } from 'vitest';
import type { Season } from '../services/catalog.types';
import { seasonOn, validateSeason } from './season-utils';

const seasons: Season[] = [
  {
    id: 'td26',
    code: 'TD26',
    name: 'Thu–Đông 2026',
    type: 'off_peak',
    startDate: '2026-10-01',
    endDate: '2026-12-19',
    priority: 1,
    defaultSurchargePct: 0,
  },
  {
    id: 'xuan27',
    code: 'XU27',
    name: 'Xuân 2027',
    type: 'shoulder',
    startDate: '2027-02-16',
    endDate: '2027-04-30',
    priority: 2,
    defaultSurchargePct: 0,
  },
  {
    id: 'he27',
    code: 'HE27',
    name: 'Hè 2027',
    type: 'peak',
    startDate: '2027-05-01',
    endDate: '2027-08-31',
    priority: 2,
    defaultSurchargePct: 10,
  },
];

describe('Mùa', () => {
  it('mùa ưu tiên cao hơn thắng khi chồng ngày', () => {
    const le304: Season = {
      ...seasons[1],
      id: 'le',
      name: 'Lễ 30/4 2027',
      startDate: '2027-04-28',
      endDate: '2027-05-03',
      priority: 5,
    };
    expect(seasonOn([...seasons, le304], '2027-04-30')?.id).toBe('le');
    expect(seasonOn(seasons, '2026-12-10')?.id).toBe('td26');
  });

  it('đến < từ và trùng khoảng cùng ưu tiên bị chặn', () => {
    expect(validateSeason({ startDate: '2027-05-03', endDate: '2027-04-28', priority: 5 }, seasons)).toBe(
      'Ngày kết thúc phải sau ngày bắt đầu',
    );
    expect(validateSeason({ startDate: '2027-04-28', endDate: '2027-05-03', priority: 2 }, seasons)).toBe(
      'Trùng Xuân 2027 — đặt ưu tiên khác',
    );
    expect(
      validateSeason({ startDate: '2027-04-28', endDate: '2027-05-03', priority: 5 }, seasons),
    ).toBeNull();
  });
});
