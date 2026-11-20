import { describe, expect, it } from 'vitest';
import type { Supplier } from '../services/supplier.types';
import {
  contactSchema,
  EMPTY_CONTACT,
  nextSupplierCode,
  supplierSchema,
  toContactInput,
  toSupplierInput,
  toSupplierValues,
  type SupplierFormValues,
} from './supplier-schemas';

const valid: SupplierFormValues = {
  ...toSupplierValues(undefined, {}),
  name: 'Sơn Trà Transport 2',
  code: 'STT2',
  type: 'vehicle',
  regionId: 'rg-dn',
  vehicleRegionId: '101',
  address: '12 Ngô Quyền, Sơn Trà, Đà Nẵng',
  contact: {
    ...EMPTY_CONTACT,
    name: 'Anh Phúc',
    title: 'Điều hành',
    phone: '0905 111 222',
    zalo: '0905111222',
  },
};

const issues = (values: SupplierFormValues, allowed: Parameters<typeof supplierSchema>[0] = null) => {
  const r = supplierSchema(allowed).safeParse(values);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join('.'), i.message]));
};

describe('Form NCC (SupplierForm)', () => {
  it('nhận NCC hợp lệ và chuyển sang SupplierInput với liên hệ chính', () => {
    expect(issues(valid)).toEqual({});
    const input = toSupplierInput(valid);
    expect(input).toMatchObject({ type: 'vehicle', code: 'STT2', hotel: undefined, status: 'active' });
    expect(input.contacts).toEqual([
      expect.objectContaining({
        name: 'Anh Phúc',
        phone: '0905 111 222',
        zalo: '0905111222',
        isPrimary: true,
      }),
    ]);
  });

  it('báo lỗi trường bắt buộc, MST, mã và hạng sao cho khách sạn', () => {
    const errors = issues({ ...valid, name: ' ', code: 'st', taxCode: '12345', type: 'hotel', regionId: '' });
    expect(errors).toMatchObject({
      name: 'Nhập tên nhà cung cấp',
      code: expect.stringContaining('Mã gồm'),
      taxCode: expect.stringContaining('10 số'),
      regionId: 'Chọn khu vực',
      starTierId: 'Chọn hạng sao',
    });
    expect(issues({ ...valid, taxCode: '0401234567-001' })).toEqual({});
  });

  it('chỉ cho chọn loại thuộc bộ phận của người dùng', () => {
    expect(issues(valid, ['hotel'])).toEqual({ type: 'Chỉ chọn được loại thuộc bộ phận của bạn' });
    expect(issues(valid, ['vehicle', 'visa'])).toEqual({});
  });

  it('liên hệ đầu tiên là tuỳ chọn, nhưng nếu nhập thì cần tên và ít nhất 1 kênh', () => {
    expect(issues({ ...valid, contact: EMPTY_CONTACT })).toEqual({});
    expect(toSupplierInput({ ...valid, contact: EMPTY_CONTACT }).contacts).toEqual([]);
    expect(issues({ ...valid, contact: { ...EMPTY_CONTACT, title: 'Điều hành' } })).toMatchObject({
      'contact.name': 'Nhập tên người liên hệ',
      'contact.phone': expect.stringContaining('ít nhất 1 kênh'),
    });
  });

  it('sửa NCC giữ nguyên danh sách liên hệ và thuộc tính khách sạn', () => {
    const existing = {
      id: 'sup-x',
      contacts: [{ id: 'ct-1', name: 'Mai', phone: '0905', isPrimary: true }],
      hotel: { starTierId: 'st-4', checkInTime: '14:00' },
      status: 'active',
    } as unknown as Supplier;
    const input = toSupplierInput({ ...valid, type: 'hotel', starTierId: 'st-5i' }, existing);
    expect(input.contacts).toEqual([{ name: 'Mai', phone: '0905', isPrimary: true }]);
    expect(input.hotel).toEqual({ starTierId: 'st-5i', checkInTime: '14:00' });
  });

  it('gợi ý mã NCC kế tiếp theo loại dịch vụ', () => {
    expect(nextSupplierCode('hotel', ['KS-001', 'KS-029', 'NH-040', 'SVD'])).toBe('KS-030');
    expect(nextSupplierCode('attraction', [])).toBe('CD-001');
    expect(nextSupplierCode('restaurant', ['NH-009'])).toBe('NH-010');
  });
});

describe('Liên hệ (ContactList)', () => {
  const base = { ...EMPTY_CONTACT, name: 'Nguyễn Hoàng Yến' };
  it('cần ít nhất 1 kênh; email đúng dạng; điện thoại 9–15 số', () => {
    expect(contactSchema.safeParse(base).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, wechat: 'yen_nov' }).success).toBe(true);
    expect(contactSchema.safeParse({ ...base, email: 'yen@' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, phone: '0236 392 9999' }).success).toBe(true);
    expect(contactSchema.safeParse({ ...base, phone: '12ab' }).success).toBe(false);
  });

  it('bỏ trường rỗng khi lưu', () => {
    expect(toContactInput({ ...base, phone: '0905 112 233', title: ' ' })).toEqual({
      name: 'Nguyễn Hoàng Yến',
      phone: '0905 112 233',
      isPrimary: false,
      title: undefined,
      email: undefined,
      zalo: undefined,
      wechat: undefined,
    });
  });
});
