import { describe, expect, it } from 'vitest';
import { dayPlace } from './day-place';
import { needsLodging, nightsConfigured } from './lodging-night';

describe('dayPlace (UC-T04)', () => {
  it('ghép khu vực và số đêm', () => {
    expect(dayPlace({ areaName: 'Hà Nội', nights: 1 })).toBe('Hà Nội · nghỉ 1 đêm');
    expect(dayPlace({ areaName: 'Hạ Long', nights: 0 })).toBe('Hạ Long');
    expect(dayPlace({ areaName: undefined, nights: 2 })).toBe('nghỉ 2 đêm');
  });

  it('ngày chưa có khu vực và không nghỉ đêm thì không hiện gì', () => {
    expect(dayPlace({ areaName: undefined, nights: 0 })).toBeUndefined();
    expect(dayPlace({})).toBeUndefined();
    expect(dayPlace({ areaName: '  ', nights: undefined })).toBeUndefined();
  });
});

describe('needsLodging / nightsConfigured (báo "đêm chưa có khách sạn")', () => {
  const day = (dayNo: number, nights?: number) => ({ dayNo, nights });

  it('tour đã nhập số đêm: chỉ ngày có nghỉ đêm mới cần khách sạn', () => {
    const days = [day(1, 2), day(2, 0), day(3, 1), day(4, 0)];
    const configured = nightsConfigured(days);
    expect(configured).toBe(true);
    expect(days.map((d) => needsLodging(d, configured, 3))).toEqual([true, false, true, false]);
  });

  it('tour cũ chưa nhập số đêm nào: giữ quy tắc cũ (mọi ngày trừ ngày cuối)', () => {
    const days = [day(1), day(2, 0), day(3, 0)];
    const configured = nightsConfigured(days);
    expect(configured).toBe(false);
    expect(days.map((d) => needsLodging(d, configured, 2))).toEqual([true, true, false]);
  });

  it('dịch vụ chưa phân ngày (ngày 0) không bao giờ cần khách sạn', () => {
    expect(needsLodging(day(0, 3), true, 5)).toBe(false);
    expect(needsLodging(day(0), false, 5)).toBe(false);
  });
});
