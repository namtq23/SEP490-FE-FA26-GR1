import { describe, expect, it } from 'vitest';
import type { PriceSheetRow } from '@/features/price-sheets/services/price-sheet-view.types';
import type { SupplierSummary } from '../services/supplier-view.types';
import { orderContacts, seasonSheetRows, serviceSummary, telLink, zaloLink } from './profile-views';
import { filterSuppliers, normalizeText } from './supplier-list';

const DAY = '2026-10-06';
const SEASONS = [
  { id: 'td25', name: 'Thu–Đông 2025', startDate: '2025-10-01', endDate: '2025-12-19' },
  { id: 'td26', name: 'Thu–Đông 2026', startDate: '2026-10-01', endDate: '2026-12-19' },
  { id: 'tet27', name: 'Noel–Tết 2027', startDate: '2026-12-20', endDate: '2027-02-15' },
  { id: 'xuan27', name: 'Xuân 2027', startDate: '2027-02-16', endDate: '2027-04-30' },
  { id: 'he27', name: 'Hè 2027', startDate: '2027-05-01', endDate: '2027-08-31' },
];
const row = (id: string, seasonId: string, version = 1, contractId = 'ct-26') =>
  ({
    sheet: { id, seasonId, version, contractId, updatedAt: '2026-10-01T00:00:00Z' },
  }) as unknown as PriceSheetRow;

describe('Bảng giá theo mùa (tab Tổng quan)', () => {
  it('bảng mới nhất mỗi mùa + mùa chưa có giá trong hiệu lực HĐ; mùa đang/sắp tới trước, mùa đã qua sau', () => {
    const rows = seasonSheetRows(
      SEASONS,
      [row('a', 'td26'), row('b', 'tet27'), row('b2', 'tet27', 2), row('old', 'td25', 1, 'ct-25')],
      [
        { id: 'ct-25', status: 'expired', validFrom: '2025-10-01', validTo: '2026-09-30' },
        { id: 'ct-26', status: 'active', validFrom: '2026-10-01', validTo: '2027-04-30' },
      ],
      DAY,
    );
    expect(rows.map((r) => [r.season.id, r.sheet?.sheet.id ?? null, r.contractId])).toEqual([
      ['td26', 'a', 'ct-26'],
      ['tet27', 'b2', 'ct-26'],
      ['xuan27', null, 'ct-26'],
      ['td25', 'old', 'ct-25'],
    ]);
  });
});

describe('Tiện ích hồ sơ NCC', () => {
  it('tóm tắt dịch vụ theo loại', () => {
    expect(
      serviceSummary({
        id: 'r',
        supplierId: 's',
        type: 'vehicle',
        code: 'R',
        name: 'R',
        active: true,
        sortOrder: 1,
        standardKm: 30,
        standardHours: 1.5,
        seats: 29,
      }),
    ).toBe('30 km · 1,5 giờ · 29 chỗ');
    expect(
      serviceSummary({
        id: 'v',
        supplierId: 's',
        type: 'visa',
        code: 'V',
        name: 'V',
        active: true,
        sortOrder: 1,
        visaKind: 'group',
        countries: ['TW', 'CN'],
        processingDays: 5,
      }),
    ).toBe('Visa đoàn · TW, CN · 5 ngày');
  });

  it('liên hệ chính lên đầu; liên kết gọi và Zalo', () => {
    expect(
      orderContacts([
        { isPrimary: false, n: 1 },
        { isPrimary: true, n: 2 },
      ]).map((c) => c.n),
    ).toEqual([2, 1]);
    expect(telLink('0905 112 233')).toBe('tel:0905112233');
    expect(zaloLink('+84 905 112 233')).toBe('https://zalo.me/0905112233');
    expect(zaloLink('abc')).toBeNull();
  });

  it('lọc danh sách NCC: bỏ dấu, loại, khu vực, trạng thái HĐ, chưa có HĐ', () => {
    const s = (
      id: string,
      name: string,
      type: 'hotel' | 'vehicle',
      regionId: string,
      contract: 'active' | 'expiring' | null,
    ) =>
      ({
        supplier: { id, name, code: id.toUpperCase(), type, regionId },
        regionName: regionId,
        currentContract: contract ? { status: contract, code: `${id}-HD` } : null,
      }) as unknown as SupplierSummary;
    const rows = [
      s('stt', 'Sơn Trà Transport', 'vehicle', 'dn', 'active'),
      s('fur', 'Furama Resort Đà Nẵng', 'hotel', 'dn', 'expiring'),
      s('new', 'Nhà xe mới', 'vehicle', 'hn', null),
    ];
    const base = { q: '', type: 'all', region: 'all', contract: 'all' } as const;
    expect(normalizeText('Sơn Trà Đà Nẵng')).toBe('son tra da nang');
    expect(filterSuppliers(rows, { ...base, q: 'son tra' }).map((r) => r.supplier.id)).toEqual(['stt']);
    expect(
      filterSuppliers(rows, { ...base, type: 'vehicle', region: 'dn' }).map((r) => r.supplier.id),
    ).toEqual(['stt']);
    expect(filterSuppliers(rows, { ...base, contract: 'expiring' }).map((r) => r.supplier.id)).toEqual([
      'fur',
    ]);
    expect(filterSuppliers(rows, { ...base, contract: 'none' }).map((r) => r.supplier.id)).toEqual(['new']);
    expect(filterSuppliers(rows, { ...base, q: 'fur-hd' }).map((r) => r.supplier.id)).toEqual(['fur']);
  });
});
