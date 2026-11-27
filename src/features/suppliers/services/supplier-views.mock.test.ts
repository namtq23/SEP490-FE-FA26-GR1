import { beforeEach, describe, expect, it } from 'vitest';
import { now, today } from '@/lib/clock';
import { mockStore } from '@/mocks/store';
import { summarize, toContractView, toProfile } from './supplier-views.mock';
import type { PriceContract } from './contract.types';

const baseContract: PriceContract = {
  id: 'ct-test',
  supplierId: 'sup-furama',
  code: 'TEST-01',
  kind: 'ANNUAL',
  validFrom: '2020-01-01',
  validTo: '2020-12-31',
  negotiating: false,
  createdBy: 'u-lan',
  createdAt: '2020-01-01T00:00:00.000Z',
};

describe('toContractView', () => {
  it('gắn status và daysLeft tính theo ngày hôm nay', () => {
    const view = toContractView(baseContract);
    expect(view.id).toBe('ct-test');
    expect(view.status).toBe('expired');
    expect(view.daysLeft).toBeLessThan(0);
  });

  it('HĐ đang đàm phán → status negotiating dù còn hiệu lực xa', () => {
    const view = toContractView({ ...baseContract, negotiating: true, validTo: '2099-12-31' });
    expect(view.status).toBe('negotiating');
  });
});

describe('summarize', () => {
  beforeEach(() => mockStore.reset());

  it('gộp vùng, hạng sao, HĐ hiện hành, số HĐ/bảng giá và khảo sát gần nhất', () => {
    const summary = mockStore.read((db) => summarize(db, 'sup-furama'));
    expect(summary.supplier.id).toBe('sup-furama');
    expect(summary.regionName).toBe('Đà Nẵng');
    expect(summary.starTierName).toBeTruthy();
    expect(summary.scale).toContain('★');
    expect(Object.values(summary.contractCounts).some((n) => (n ?? 0) > 0)).toBe(true);
    expect(Object.values(summary.sheetCounts).some((n) => (n ?? 0) > 0)).toBe(true);
    expect(summary.serviceCount).toBeGreaterThan(0);
    expect(summary.latestSurvey).not.toBeNull();
    expect(summary.latestSurvey?.verdict).toBeTruthy();
    expect(summary.lastActivityAt <= now()).toBe(true);
  });

  it('NCC chỉ có khảo sát nháp → latestSurvey null (bỏ qua bản nháp)', () => {
    const summary = mockStore.read((db) => summarize(db, 'sup-bamboo'));
    expect(summary.latestSurvey).toBeNull();
  });

  it('NCC không phải khách sạn → không có starTierName', () => {
    const summary = mockStore.read((db) => summarize(db, 'sup-viettrans'));
    expect(summary.starTierName).toBeUndefined();
  });

  it('bỏ qua mốc thời gian trong tương lai khi tính lastActivityAt', () => {
    const before = mockStore.read((db) => summarize(db, 'sup-mtdn'));
    mockStore.write(['contracts'], (db) => {
      db.contracts.push({
        ...baseContract,
        id: 'ct-future-test',
        supplierId: 'sup-mtdn',
        code: 'FUTURE-01',
        createdAt: '2099-01-01T00:00:00.000Z',
      });
    });
    const after = mockStore.read((db) => summarize(db, 'sup-mtdn'));
    expect(after.lastActivityAt).toBe(before.lastActivityAt);
    expect(after.lastActivityAt).not.toBe('2099-01-01T00:00:00.000Z');
  });

  it('bảng giá Đã duyệt quá ngày hiệu lực được tính là Hết hiệu lực trong sheetCounts', () => {
    mockStore.write(['priceSheets'], (db) => {
      const sheet = db.priceSheets.find((s) => s.supplierId === 'sup-mtdn' && s.status === 'approved');
      if (sheet) sheet.effectiveTo = '2000-01-01';
    });
    const summary = mockStore.read((db) => summarize(db, 'sup-mtdn'));
    expect(summary.sheetCounts.expired).toBeGreaterThan(0);
  });
});

describe('toProfile', () => {
  beforeEach(() => mockStore.reset());

  it('gộp items, contracts (mới hết hạn trước), createdByName, itemSeasons, netPrices, activeExceptions', () => {
    const profile = mockStore.read((db) => toProfile(db, 'sup-mtdn'));
    expect(profile.items.length).toBeGreaterThan(0);
    expect(profile.contracts.length).toBeGreaterThan(0);
    const validTos = profile.contracts.map((c) => c.validTo);
    expect(validTos).toEqual([...validTos].sort().reverse());
    expect(profile.createdByName).not.toBe('');
    expect(profile.netPrices).not.toBeNull();
    expect(profile.netPrices?.byItem).toBeTruthy();
    expect(Object.keys(profile.itemSeasons).length).toBeGreaterThan(0);
    expect(Array.isArray(profile.activeExceptions)).toBe(true);
  });

  it('NCC chưa có bảng giá Đã duyệt hiện hành → netPrices null', () => {
    const profile = mockStore.read((db) => toProfile(db, 'sup-furama'));
    expect(profile.netPrices).toBeNull();
  });

  it('createdByName rỗng khi người tạo không còn trong danh mục user', () => {
    mockStore.write(['suppliers'], (db) => {
      const supplier = db.suppliers.find((s) => s.id === 'sup-furama')!;
      supplier.createdBy = 'u-khong-ton-tai';
    });
    const profile = mockStore.read((db) => toProfile(db, 'sup-furama'));
    expect(profile.createdByName).toBe('');
  });

  it('chỉ liệt kê ngoại lệ giá đang active và trong khoảng hiệu lực hôm nay', () => {
    const day = today();
    mockStore.write(['exceptions'], (db) => {
      db.exceptions.push({
        id: 'exc-test-active',
        supplierId: 'sup-mtdn',
        name: 'Ngoại lệ test đang áp dụng',
        status: 'active',
        validFrom: day,
        validTo: day,
      } as never);
      db.exceptions.push({
        id: 'exc-test-inactive',
        supplierId: 'sup-mtdn',
        name: 'Ngoại lệ test đã tắt',
        status: 'inactive',
        validFrom: day,
        validTo: day,
      } as never);
    });
    const profile = mockStore.read((db) => toProfile(db, 'sup-mtdn'));
    expect(profile.activeExceptions).toContain('Ngoại lệ test đang áp dụng');
    expect(profile.activeExceptions).not.toContain('Ngoại lệ test đã tắt');
  });
});
