import { MockError, newId, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { Country, CountryReference, CountryService } from './country.types';

/** Bản mock: khu vực lấy từ kho mock (`db.regions`); danh sách chuẩn rút gọn vài nước hay dùng. */
const REFERENCE: Omit<CountryReference, 'added'>[] = [
  { code: 'VN', name: 'Việt Nam', nameEn: 'Vietnam' },
  { code: 'TH', name: 'Thái Lan', nameEn: 'Thailand' },
  { code: 'CN', name: 'Trung Quốc', nameEn: 'China' },
  { code: 'TW', name: 'Đài Loan', nameEn: 'Taiwan' },
  { code: 'KR', name: 'Hàn Quốc', nameEn: 'Korea, Republic of' },
  { code: 'JP', name: 'Nhật Bản', nameEn: 'Japan' },
  { code: 'LA', name: 'Lào', nameEn: 'Laos' },
  { code: 'KH', name: 'Campuchia', nameEn: 'Cambodia' },
];

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

function listCountries(): Country[] {
  return mockStore.read((db) =>
    db.regions.map((r) => ({
      ...r,
      nameEn: REFERENCE.find((c) => c.code === r.code)?.nameEn ?? null,
      supplierCount: db.suppliers.filter((s) => s.regionId === r.id).length,
    })),
  );
}

/** Vài địa chỉ mẫu cho chế độ mock (khu vực theo mã của kho mock). */
const MOCK_ADDRESSES = [
  { label: 'Bãi Cháy', description: 'Bãi Cháy, Hạ Long, Quảng Ninh, Việt Nam', regionCode: 'HL' },
  { label: '36 Hàng Bè', description: '36 Hàng Bè, Hoàn Kiếm, Hà Nội, Việt Nam', regionCode: 'HN' },
  {
    label: 'Võ Nguyên Giáp',
    description: 'Võ Nguyên Giáp, Ngũ Hành Sơn, Đà Nẵng, Việt Nam',
    regionCode: 'DN',
  },
];

export const countryMock: CountryService = {
  suggestAddresses: (q, countryId) =>
    respond(() => {
      const regions = listCountries();
      const query = fold(q);
      return MOCK_ADDRESSES.flatMap((a) => {
        const region = regions.find((r) => r.code === a.regionCode);
        if (!region || (countryId && region.id !== countryId) || !fold(a.description).includes(query))
          return [];
        return [
          {
            label: a.label,
            description: a.description,
            countryCode: region.code,
            countryId: region.id,
            placeId: a.label,
          },
        ];
      });
    }),
  page: ({ search, page, pageSize }) =>
    respond(() => {
      const q = fold(search ?? '');
      const rows = listCountries().filter(
        (c) => !q || fold(`${c.code} ${c.name} ${c.nameEn ?? ''}`).includes(q),
      );
      const start = (page - 1) * pageSize;
      return {
        data: rows.slice(start, start + pageSize),
        meta: {
          page,
          pageSize,
          total: rows.length,
          totalPages: Math.max(1, Math.ceil(rows.length / pageSize)),
        },
      };
    }),
  reference: (search) =>
    respond(() => {
      const added = new Set(listCountries().map((c) => c.code));
      const q = fold(search);
      return REFERENCE.filter((c) => !q || fold(`${c.code} ${c.name} ${c.nameEn}`).includes(q)).map((c) => ({
        ...c,
        added: added.has(c.code),
      }));
    }),
  create: (code) =>
    respond(() =>
      mockStore.write(['regions'], (db) => {
        const ref = REFERENCE.find((c) => c.code === code);
        if (!ref) throw new MockError(`Mã ${code} không có trong danh sách quốc gia chuẩn`);
        if (db.regions.some((r) => r.code === code)) throw new MockError(`${ref.name} đã có trong danh mục`);
        const region = { id: newId('rg'), code, name: ref.name };
        db.regions.push(region);
        return { ...region, nameEn: ref.nameEn, supplierCount: 0 };
      }),
    ),
  rename: (id, name) =>
    respond(() =>
      mockStore.write(['regions'], (db) => {
        const region = db.regions.find((r) => r.id === id);
        if (!region) throw new MockError('Không tìm thấy khu vực', 'not_found');
        region.name = name;
        return listCountries().find((c) => c.id === id) ?? { ...region, nameEn: null, supplierCount: 0 };
      }),
    ),
  remove: (id) =>
    respond(() =>
      mockStore.write(['regions'], (db) => {
        if (db.suppliers.some((s) => s.regionId === id))
          throw new MockError('Không xoá được: khu vực đang có nhà cung cấp');
        db.regions = db.regions.filter((r) => r.id !== id);
      }),
    ),
};
