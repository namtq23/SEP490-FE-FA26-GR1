import { describe, expect, it } from 'vitest';
import { toContactBody, toProfile, toSupplierBody, type ApiSupplierDetail } from './supplier.mapper';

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
    });
  });
});
