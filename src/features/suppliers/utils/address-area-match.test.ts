import { describe, expect, it } from 'vitest';
import { inferVehicleRegionFromArea, matchAreaFromAddress } from './address-area-match';

const AREAS = [
  { id: '1', countryId: 'vn', countryName: 'Việt Nam', code: 'HA-NOI', name: 'Hà Nội', areaType: 'CITY' as const },
  {
    id: '2',
    countryId: 'vn',
    countryName: 'Việt Nam',
    code: 'QUANG-NINH',
    name: 'Quảng Ninh',
    areaType: 'PROVINCE' as const,
  },
  { id: '3', countryId: 'vn', countryName: 'Việt Nam', code: 'CA-MAU', name: 'Cà Mau', areaType: 'PROVINCE' as const },
  {
    id: '4',
    countryId: 'vn',
    countryName: 'Việt Nam',
    code: 'HO-CHI-MINH',
    name: 'TP. Hồ Chí Minh',
    areaType: 'CITY' as const,
  },
];

const REGIONS = [
  { id: 'r1', code: 'NORTH', name: 'Miền Bắc' },
  { id: 'r2', code: 'CENTRAL', name: 'Miền Trung' },
  { id: 'r3', code: 'SOUTH', name: 'Miền Nam' },
];

describe('address-area-match', () => {
  it('matches province/city from address text', () => {
    expect(matchAreaFromAddress('Bãi Cháy, Hạ Long, Quảng Ninh', AREAS, 'vn')?.id).toBe('2');
    expect(matchAreaFromAddress('123 Lê Lợi, Quận 1, Thành phố Hồ Chí Minh', AREAS, 'vn')?.id).toBe('4');
  });

  it('infers vehicle region from matched province', () => {
    expect(inferVehicleRegionFromArea('Quảng Ninh', REGIONS)?.id).toBe('r1');
    expect(inferVehicleRegionFromArea('Đà Nẵng', REGIONS)?.id).toBe('r2');
    expect(inferVehicleRegionFromArea('Cà Mau', REGIONS)?.id).toBe('r3');
  });
});
