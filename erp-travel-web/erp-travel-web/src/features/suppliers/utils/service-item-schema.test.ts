import { describe, expect, it } from 'vitest';
import type { ServiceItem } from '../services/service-item.types';
import { emptyServiceItemValues, toServiceItemInput, toServiceItemValues } from './service-item-convert';
import { serviceItemSchema, type ServiceItemFormValues } from './service-item-schema';
import { parseViNumber } from './vi-number';

const errorsOf = (v: ServiceItemFormValues) => {
  const r = serviceItemSchema.safeParse(v);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join('.'), i.message]));
};
const meta = { supplierId: 'sup-sontra', sortOrder: 7, active: true };

describe('Số vi-VN trong form', () => {
  it('đọc phẩy thập phân, chấm nhóm nghìn', () => {
    expect(parseViNumber('1,5')).toBe(1.5);
    expect(parseViNumber('950.000')).toBe(950_000);
    expect(parseViNumber('1.250.000,5')).toBe(1_250_000.5);
    expect(parseViNumber('14.50')).toBe(14.5);
    expect(parseViNumber('abc')).toBeNull();
    expect(parseViNumber('')).toBeNull();
  });
});

describe('Form dịch vụ theo loại (ServiceForm)', () => {
  it('tuyến xe: km, giờ (1 số lẻ), loại ghế', () => {
    const v = {
      ...emptyServiceItemValues('vehicle'),
      code: 'DN-HA-29',
      name: 'Đà Nẵng – Hội An',
      standardKm: '30',
      standardHours: '1,5',
      seats: '29',
    };
    expect(errorsOf(v)).toEqual({});
    expect(toServiceItemInput(v, meta)).toMatchObject({
      type: 'vehicle',
      standardKm: 30,
      standardHours: 1.5,
      seats: 29,
      sortOrder: 7,
    });
    expect(errorsOf({ ...v, standardKm: '', standardHours: '1,25', seats: '30' })).toEqual({
      standardKm: 'Nhập km chuẩn',
      standardHours: 'Tối đa 1 số lẻ',
      seats: 'Chọn loại ghế',
    });
  });

  it('hạng phòng: sức chứa nguyên, diện tích tuỳ chọn, ROH', () => {
    const v = {
      ...emptyServiceItemValues('hotel'),
      code: 'DLX',
      name: 'Deluxe Garden',
      isRoh: true,
      areaM2: '38',
    };
    expect(errorsOf(v)).toEqual({});
    expect(toServiceItemInput(v, meta)).toMatchObject({
      type: 'hotel',
      isRoh: true,
      capacity: 2,
      areaM2: 38,
    });
    expect(errorsOf({ ...v, capacity: '2,5' })).toEqual({ capacity: 'Sức chứa là số nguyên' });
  });

  it('suất ăn: bữa, tiêu chuẩn USD 2 số lẻ, ẩm thực, ăn kiêng', () => {
    const v = {
      ...emptyServiceItemValues('restaurant'),
      code: 'SET15',
      name: 'Set Việt 15 US$',
      standardUsd: '14,50',
      cuisine: 'Việt',
      dietary: ['Chay'],
    };
    expect(errorsOf(v)).toEqual({});
    expect(toServiceItemInput(v, meta)).toMatchObject({ standardUsd: 14.5, dietarySupport: ['Chay'] });
    expect(errorsOf({ ...v, cuisine: '', standardUsd: '0' })).toMatchObject({
      cuisine: expect.stringContaining('ẩm thực'),
      standardUsd: expect.stringContaining('từ 1'),
    });
  });

  it('vé tham quan: điểm, loại vé, giá công bố VND', () => {
    const v = {
      ...emptyServiceItemValues('attraction'),
      code: 'BNH-CT',
      name: 'Bà Nà Hills cáp treo + buffet',
      venue: 'Bà Nà Hills',
      ticketType: 'Cáp treo + buffet',
      publishedPrice: '950.000',
    };
    expect(toServiceItemInput(v, meta)).toMatchObject({ publishedPriceVnd: 950_000 });
    expect(errorsOf({ ...v, venue: '' })).toEqual({ venue: 'Nhập điểm tham quan' });
  });

  it('visa: mã quốc gia ISO, số ngày xử lý', () => {
    const v = {
      ...emptyServiceItemValues('visa'),
      code: 'VD-TW',
      name: 'Visa đoàn Đài Loan',
      countries: 'tw, cn',
      processingDays: '5',
    };
    expect(errorsOf(v)).toEqual({});
    expect(toServiceItemInput(v, meta)).toMatchObject({ countries: ['TW', 'CN'], processingDays: 5 });
    expect(errorsOf({ ...v, countries: 'Taiwan' })).toMatchObject({
      countries: expect.stringContaining('2 chữ cái'),
    });
  });

  it('chỉ kiểm trường của loại đang sửa; sửa lại giữ nguyên giá trị', () => {
    const item: ServiceItem = {
      id: 'svc-1',
      supplierId: 'sup-sontra',
      type: 'vehicle',
      code: 'DN-HA-29',
      name: 'Đà Nẵng – Hội An',
      active: true,
      sortOrder: 1,
      standardKm: 30,
      standardHours: 1.5,
      seats: 29,
    };
    const values = toServiceItemValues(item);
    expect(values.standardHours).toBe('1,5');
    expect(errorsOf(values)).toEqual({});
    expect(errorsOf({ ...values, code: 'dn ha' })).toMatchObject({
      code: expect.stringContaining('chữ in hoa'),
    });
  });
});
