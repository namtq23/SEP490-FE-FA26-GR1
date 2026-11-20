import { describe, expect, it } from 'vitest';
import {
  toContactBody,
  toProfile,
  toSupplier,
  toSummary,
  toSupplierBody,
  type ApiSupplierDetail,
} from './supplier.mapper';

const api: ApiSupplierDetail = {
  id: 7,
  code: 'FUR',
  name: 'Furama',
  chineseName: '富丽华',
  serviceCategory: 'ACCOMMODATION',
  taxCode: null,
  address: '105 Võ Nguyên Giáp',
  status: 'INACTIVE',
  countryId: 1,
  countryCode: 'VN',
  countryName: 'Việt Nam',
  contacts: [
    {
      id: 3,
      supplierId: 7,
      name: 'Trang',
      position: 'Sales',
      phone: '0905',
      email: null,
      zaloWechat: '0905',
      isPrimary: true,
    },
  ],
};

describe('supplier.mapper', () => {
  it('builds the list row: current contract, contract status counts and last update from BE', () => {
    const contract = (id: number, status: 'ACTIVE' | 'EXPIRED', validTo: string, daysToExpiry: number) => ({
      id,
      supplierId: 7,
      recordedBy: 1,
      contractNumber: `HD-${id}`,
      validFrom: '2025-01-01',
      validTo,
      documentUrl: null,
      status,
      daysToExpiry,
      kind: 'PRINCIPLE',
      negotiating: false,
      note: null,
    });
    const row = toSummary({
      ...api,
      contracts: [contract(1, 'EXPIRED', '2025-12-31', -324), contract(2, 'ACTIVE', '2027-01-31', 437)],
      lastActivityAt: '2026-11-20T04:28:21.471Z',
    });
    expect(row.currentContract).toMatchObject({ code: 'HD-2', status: 'active', daysLeft: 437 });
    expect(row.contractCounts).toEqual({ active: 1, expired: 1 });
    expect(row.lastActivityAt).toBe('2026-11-20T04:28:21.471Z');
  });

  it('list row without contracts or activity stays empty', () => {
    const row = toSummary(api);
    expect(row.currentContract).toBeNull();
    expect(row.lastActivityAt).toBe('');
  });

  it('maps a BE supplier detail to the FE profile shape', () => {
    const profile = toProfile(api);
    expect(profile.supplier).toMatchObject({
      id: '7',
      code: 'FUR',
      nameZh: '富丽华',
      type: 'hotel',
      status: 'inactive',
      taxCode: undefined,
    });
    expect(profile.supplier.contacts).toEqual([
      {
        id: '3',
        name: 'Trang',
        title: 'Sales',
        phone: '0905',
        email: undefined,
        zalo: '0905',
        isPrimary: true,
      },
    ]);
    expect(profile.items).toEqual([]);
    expect(profile.currentContract).toBeNull();
  });

  it('sends empty optional fields as null and joins Zalo/WeChat into one BE column', () => {
    expect(
      toContactBody({
        name: 'An',
        title: '',
        phone: '',
        email: '',
        zalo: '0901',
        wechat: 'an_wx',
        isPrimary: false,
      }),
    ).toEqual({
      name: 'An',
      position: null,
      phone: null,
      email: null,
      zaloWechat: '0901 / an_wx',
      isPrimary: false,
    });
  });

  it('reads the country as the supplier region', () => {
    expect(toProfile(api).supplier.regionId).toBe('1');
  });

  it('builds the supplier body (region → countryId) without fields the BE does not store yet', () => {
    const body = toSupplierBody({
      code: 'X',
      name: 'X',
      nameZh: '',
      nameEn: 'En',
      type: 'visa',
      regionId: '12',
      address: 'HN',
      status: 'active',
      contacts: [],
    });
    expect(body).toEqual({
      code: 'X',
      name: 'X',
      chineseName: null,
      taxCode: null,
      address: 'HN',
      countryId: 12,
      // Chưa chọn tỉnh/thành → gửi null (xoá tỉnh cũ nếu có).
      administrativeAreaId: null,
    });
  });

  it('maps the province both ways', () => {
    const body = toSupplierBody({
      code: 'KS',
      name: 'KS Huế',
      type: 'hotel',
      regionId: '1',
      areaId: '40',
      address: 'Huế',
      status: 'active',
      contacts: [],
    });
    expect(body.administrativeAreaId).toBe(40);
    const supplier = toSupplier({
      id: 3,
      code: 'KS',
      name: 'KS Huế',
      chineseName: null,
      serviceCategory: 'ACCOMMODATION',
      taxCode: null,
      address: 'Huế',
      status: 'ACTIVE',
      countryId: 1,
      administrativeAreaId: 40,
      administrativeAreaName: 'Huế',
    });
    expect(supplier).toMatchObject({ areaId: '40', areaName: 'Huế' });
  });
});
