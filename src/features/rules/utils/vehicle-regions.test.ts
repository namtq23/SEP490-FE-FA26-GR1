import { describe, expect, it } from 'vitest';
import { VEHICLE_REGION_MESSAGE, singleVehicleRegion } from './vehicle-regions';

describe('Phạm vi vùng miền của quy tắc xe', () => {
  it('hợp lệ khi chọn đúng một vùng miền', () => {
    expect(singleVehicleRegion(['101'])).toBe(true);
    expect(singleVehicleRegion(['101', '102'])).toBe(false);
    expect(singleVehicleRegion([])).toBe(false);
    expect(singleVehicleRegion(null)).toBe(false);
    expect(singleVehicleRegion(undefined)).toBe(false);
  });

  it('có thông điệp hướng dẫn chọn vùng miền', () => {
    expect(VEHICLE_REGION_MESSAGE).toBe(
      'Chọn đúng một vùng miền: Miền Bắc, Miền Trung hoặc Miền Nam',
    );
  });
});
