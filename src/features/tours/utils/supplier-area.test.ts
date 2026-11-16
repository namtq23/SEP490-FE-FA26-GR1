import { describe, expect, it } from 'vitest';
import legacy from '../data/vietnam-areas/legacy.json';
import current from '../data/vietnam-areas/current.json';
import { areaChoices, supplierAreas } from './supplier-area';
import type { SupplierChoice } from '../services/tour-resources.api';

const supplier = (address: string): SupplierChoice => ({
  id: 1,
  code: 'TEST',
  name: 'NCC thử',
  chineseName: null,
  serviceCategory: 'ATTRACTION',
  countryCode: 'VN',
  address,
  administrativeAreaId: null,
  administrativeAreaName: null,
});

describe('địa giới trong bộ chọn NCC', () => {
  it('có hai danh mục toàn quốc và giữ quan hệ theo mã', () => {
    expect(legacy).toHaveLength(63);
    const districts = legacy.flatMap((p) => p.districts);
    expect(districts).toHaveLength(696);
    expect(new Set(districts.flatMap((d) => d.wards.map((w) => w.code))).size).toBe(10035);
    expect(current).toHaveLength(34);
    expect(new Set(current.flatMap((p) => p.wards.map((w) => w.code))).size).toBe(3321);
    expect(areaChoices({ mode: 'legacy', province: '01', district: '001' }).localities).toContainEqual({
      code: '00007',
      name: 'Phường Cống Vị',
    });
    expect(
      areaChoices({ mode: 'current', province: '' }).provinces.some(
        (p) => p.code === '24' && p.name === 'Thành phố Bắc Ninh',
      ),
    ).toBe(true);
  });

  it('chỉ đối chiếu đến cấp tỉnh khi một phường cũ tách ra nhiều phường mới', () => {
    const { legacy, current } = supplierAreas(
      supplier('Số 5, Phường Cống Vị, Quận Ba Đình, Hà Nội, Việt Nam'),
    );
    expect(legacy).toEqual({ province: '01', district: '001', locality: '00007' });
    expect(current).toEqual(expect.objectContaining({ province: '01' }));
    expect(current?.locality).toBeUndefined();
  });

  it('đối chiếu địa chỉ Trường Yên cũ và không suy ngược một phường sáp nhập thành duy nhất một xã cũ', () => {
    expect(supplierAreas(supplier('Xã Trường Yên, Thành phố Hoa Lư, Tỉnh Ninh Bình, Việt Nam'))).toEqual({
      legacy: { province: '37', district: '374', locality: '14533' },
      current: { province: '37', locality: '14533' },
    });
    const result = supplierAreas(supplier('Phường Tây Hoa Lư, Tỉnh Ninh Bình, Việt Nam'));
    expect(result.current).toEqual({ province: '37', locality: '14533' });
    expect(result.legacy?.province).toBe('37');
    expect(result.legacy?.locality).toBeUndefined();
  });

  it('giữ địa bàn rộng khi hồ sơ chỉ có tên một thành phố cũ', () => {
    const result = supplierAreas(supplier('Thành phố Hội An, Tỉnh Quảng Nam, Việt Nam'));
    expect(result.legacy).toEqual(expect.objectContaining({ province: '49' }));
    expect(result.legacy?.district).toBeDefined();
    expect(result.current).toEqual({ province: '48' });
  });
  it('ưu tiên tỉnh/thành khai trong DB, địa chỉ chỉ chi tiết thêm khi cùng tỉnh', () => {
    const hue = current.find((p) => p.name.includes('Huế'))!.code;
    const dbOnly = { ...supplier(''), administrativeAreaName: 'Huế' };
    expect(supplierAreas(dbOnly).current).toEqual({ province: hue });
    // Địa chỉ ghi tỉnh khác với DB → tin DB.
    const conflict = { ...supplier('Hà Nội, Việt Nam'), administrativeAreaName: 'Huế' };
    expect(supplierAreas(conflict).current?.province).toBe(hue);
    const hcm = current.find((p) => p.name.includes('Hồ Chí Minh'))!.code;
    expect(supplierAreas({ ...supplier(''), administrativeAreaName: 'TP. Hồ Chí Minh' }).current).toEqual({
      province: hcm,
    });
  });
});
