import { describe, expect, it } from 'vitest';
import { exactProvince, provinceInputError, rankProvinces } from './province-search';

const options = [
  { id: 1, name: 'Thành phố Hà Nội' },
  { id: 2, name: 'Quảng Ninh' },
  { id: 3, name: 'Hà Giang' },
  { id: 4, name: 'Ninh Bình' },
  { id: 5, name: 'TP. Hồ Chí Minh' },
  { id: 6, name: 'Đà Nẵng' },
  { id: 7, name: 'Khánh Hòa' },
];
const names = (q: string) => rankProvinces(options, q).map((o) => o.name);

describe('rankProvinces', () => {
  it('lists everything alphabetically when nothing is typed', () => {
    expect(names('')).toEqual([
      'Đà Nẵng',
      'Hà Giang',
      'Khánh Hòa',
      'Ninh Bình',
      'Quảng Ninh',
      'Thành phố Hà Nội',
      'TP. Hồ Chí Minh',
    ]);
  });

  it('matches without diacritics and ignores administrative prefixes', () => {
    expect(names('da nang')).toEqual(['Đà Nẵng']);
    expect(names('ha noi')).toEqual(['Thành phố Hà Nội']);
    expect(names('ho chi')).toEqual(['TP. Hồ Chí Minh']);
  });

  it('puts name-start matches before word-start and substring matches', () => {
    expect(names('ninh')).toEqual(['Ninh Bình', 'Quảng Ninh']);
    expect(names('ha')).toEqual(['Hà Giang', 'Thành phố Hà Nội', 'Khánh Hòa']);
  });

  it('returns nothing for unknown text', () => {
    expect(names('bangkok')).toEqual([]);
  });
});

describe('exactProvince', () => {
  it('finds a province typed in full, with or without accents or prefix', () => {
    expect(exactProvince(options, 'ha noi')?.id).toBe(1);
    expect(exactProvince(options, 'Thành phố Hà Nội')?.id).toBe(1);
    expect(exactProvince(options, 'Quảng Ninh ')?.id).toBe(2);
    expect(exactProvince(options, 'ninh')).toBeUndefined();
  });
});

describe('provinceInputError', () => {
  const chosen = [options[1]];
  const available = options.filter((o) => o.id !== 2);
  it('is silent for empty or still-matching text', () => {
    expect(provinceInputError('  ', available, chosen)).toBeUndefined();
    expect(provinceInputError('ha', available, chosen)).toBeUndefined();
  });
  it('flags text that matches no province', () => {
    expect(provinceInputError('Bangkok', available, chosen)).toMatch(/Không có tỉnh\/thành “Bangkok”/);
  });
  it('flags a province that is already chosen', () => {
    expect(provinceInputError('quang ninh', available, chosen)).toMatch(/đã có trong danh sách/);
  });
});
