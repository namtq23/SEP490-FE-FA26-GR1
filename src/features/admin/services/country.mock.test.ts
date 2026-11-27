import { beforeEach, describe, expect, it } from 'vitest';
import { mockStore } from '@/mocks/store';
import { countryMock } from './country.mock';

describe('countryMock', () => {
  beforeEach(() => {
    mockStore.reset();
  });

  describe('page', () => {
    it('lists seeded regions with supplier counts, paginated', async () => {
      const res = await countryMock.page({ search: '', page: 1, pageSize: 3 });
      expect(res.meta.total).toBe(8);
      expect(res.meta.totalPages).toBe(3);
      expect(res.data).toHaveLength(3);
      const dn = (await countryMock.page({ search: 'Đà Nẵng', page: 1, pageSize: 10 })).data[0];
      expect(dn).toMatchObject({ code: 'DN' });
      expect(dn!.supplierCount).toBeGreaterThan(0);
    });

    it('filters case/diacritic-insensitively by code, name or English name', async () => {
      const byCode = await countryMock.page({ search: 'hl', page: 1, pageSize: 10 });
      expect(byCode.data.map((c) => c.code)).toEqual(['HL']);
      const byFoldedName = await countryMock.page({ search: 'ha long', page: 1, pageSize: 10 });
      expect(byFoldedName.data.map((c) => c.code)).toEqual(['HL']);
      const none = await countryMock.page({ search: 'zzz-no-match', page: 1, pageSize: 10 });
      expect(none.data).toEqual([]);
      expect(none.meta.totalPages).toBe(1);
    });
  });

  describe('reference', () => {
    it('lists standard countries with added=false when none have been added yet', async () => {
      const list = await countryMock.reference('');
      expect(list.map((c) => c.code)).toContain('VN');
      expect(list.every((c) => c.added === false)).toBe(true);
    });

    it('filters by query and marks added=true once a country has been created', async () => {
      await countryMock.create('VN');
      const list = await countryMock.reference('viet');
      expect(list).toEqual([{ code: 'VN', name: 'Việt Nam', nameEn: 'Vietnam', added: true }]);
    });
  });

  describe('create', () => {
    it('adds a standard country as a new region', async () => {
      const created = await countryMock.create('TH');
      expect(created).toMatchObject({ code: 'TH', name: 'Thái Lan', nameEn: 'Thailand', supplierCount: 0 });
      const regions = mockStore.read((db) => db.regions);
      expect(regions.some((r) => r.code === 'TH')).toBe(true);
    });

    it('rejects a code not in the standard reference list', async () => {
      await expect(countryMock.create('US')).rejects.toThrow('không có trong danh sách quốc gia chuẩn');
    });

    it('rejects adding a country that is already in the catalog', async () => {
      await countryMock.create('JP');
      await expect(countryMock.create('JP')).rejects.toThrow('đã có trong danh mục');
    });
  });

  describe('rename', () => {
    it('renames an existing region and returns it with supplier count/nameEn', async () => {
      const regionId = mockStore.read((db) => db.regions.find((r) => r.code === 'HN')!.id);
      const renamed = await countryMock.rename(regionId, 'Hà Nội mới');
      expect(renamed).toMatchObject({ code: 'HN', name: 'Hà Nội mới' });
      expect(mockStore.read((db) => db.regions.find((r) => r.id === regionId)?.name)).toBe('Hà Nội mới');
    });

    it('throws not_found for a missing region id', async () => {
      await expect(countryMock.rename('rg-missing', 'x')).rejects.toThrow('Không tìm thấy khu vực');
    });
  });

  describe('remove', () => {
    it('removes a region with no suppliers', async () => {
      const regionId = mockStore.read((db) => db.regions.find((r) => r.code === 'HCM')!.id);
      await countryMock.remove(regionId);
      expect(mockStore.read((db) => db.regions.some((r) => r.id === regionId))).toBe(false);
    });

    it('blocks removal when the region still has suppliers', async () => {
      const region = mockStore.read((db) => db.regions.find((r) => r.code === 'DN')!);
      expect(mockStore.read((db) => db.suppliers.some((s) => s.regionId === region.id))).toBe(true);
      await expect(countryMock.remove(region.id)).rejects.toThrow(
        'Không xoá được: khu vực đang có nhà cung cấp',
      );
      expect(mockStore.read((db) => db.regions.some((r) => r.id === region.id))).toBe(true);
    });
  });

  describe('suggestAddresses', () => {
    it('matches sample addresses by folded query text', async () => {
      const list = await countryMock.suggestAddresses('cháy');
      expect(list).toHaveLength(1);
      expect(list[0]).toMatchObject({ label: 'Bãi Cháy', countryCode: 'HL' });
    });

    it('is diacritic/case insensitive', async () => {
      const list = await countryMock.suggestAddresses('BAI CHAY');
      expect(list.map((a) => a.label)).toEqual(['Bãi Cháy']);
    });

    it('filters by countryId when given', async () => {
      const hn = mockStore.read((db) => db.regions.find((r) => r.code === 'HN')!.id);
      const matches = await countryMock.suggestAddresses('', hn);
      expect(matches.map((a) => a.label)).toEqual(['36 Hàng Bè']);
    });

    it('returns no matches for an unrelated query', async () => {
      expect(await countryMock.suggestAddresses('khong-ton-tai')).toEqual([]);
    });
  });
});
