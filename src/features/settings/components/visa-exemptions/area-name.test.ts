import { describe, expect, it } from 'vitest';
import type { AreaItem } from '../../services/visa-exemptions.api';
import { areaNameKey, checkAreaName, normalizeAreaName } from './area-name';

const area = (id: string, countryId: string, countryName: string, name: string): AreaItem => ({
  id,
  countryId,
  countryName,
  name,
});
const areas = [area('1', '1', 'Vietnam', 'Phú Quốc'), area('2', '2', 'Taiwan', 'Lào Cai')];

describe('area name checks', () => {
  it('chuẩn hoá khoảng trắng và so khớp không dấu, không phân biệt hoa thường', () => {
    expect(normalizeAreaName('  Quảng   Ninh ')).toBe('Quảng Ninh');
    expect(areaNameKey('Phú quốc')).toBe(areaNameKey('PHU  QUOC'));
  });

  it('chặn tên trùng trong cùng quốc gia và gợi ý khu vực đã có', () => {
    const r = checkAreaName('phú quốc', '1', areas);
    expect(r.error).toContain('Phú Quốc');
    expect(r.duplicate?.id).toBe('1');
  });

  it('chỉ cảnh báo khi cùng tên ở quốc gia khác', () => {
    const r = checkAreaName('Lào Cai', '1', areas);
    expect(r.error).toBeNull();
    expect(r.warning).toContain('Taiwan');
  });

  it('khi sửa thì bỏ qua chính khu vực đó', () => {
    expect(checkAreaName('Phú Quốc', '1', areas, '1').error).toBeNull();
  });

  it('chặn tên nhiều khu vực, quá ngắn hoặc không có chữ', () => {
    expect(checkAreaName('Móng Cái,Quảng Ninh', '1', areas).error).toBeTruthy();
    expect(checkAreaName('Móng Cái / Quảng Ninh', '1', areas).error).toBeTruthy();
    expect(checkAreaName('A', '1', areas).error).toBeTruthy();
    expect(checkAreaName('123', '1', areas).error).toBeTruthy();
    expect(checkAreaName('', '1', areas).error).toBeNull();
    expect(checkAreaName('Cô Tô (đảo)', '1', areas).error).toBeNull();
  });
});
