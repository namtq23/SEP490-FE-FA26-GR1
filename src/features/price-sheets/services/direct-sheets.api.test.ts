import { describe, expect, it } from 'vitest';
import { countByStatus, filterSheetRows } from '../utils/sheet-list';
import { directSheetHref, toDirectSheetRow, type ApiDirectSheet } from './direct-sheets.api';

const direct = (over: Partial<ApiDirectSheet> = {}): ApiDirectSheet => ({
  id: 'direct:visa:41:0:0:2026-01-01:2026-12-31',
  origin: 'direct',
  serviceType: 'visa',
  supplierId: 41,
  supplierName: 'Công ty Đón khách Sân bay',
  supplierCode: 'NCC-VISA',
  supplierCountryId: 1,
  contractId: null,
  contractCode: null,
  seasonId: null,
  seasonName: null,
  validFrom: '2026-01-01',
  validTo: '2026-12-31',
  priceCount: 6,
  status: 'APPROVED',
  updatedAt: '2026-11-10T03:00:00.000Z',
  ...over,
});

describe('direct price rows in the sheet list', () => {
  it('dựng dòng Đã duyệt không cần HĐ hay mùa', () => {
    const row = toDirectSheetRow(direct());
    expect(row).toMatchObject({
      origin: 'direct',
      priceCount: 6,
      href: '/price-sheets/visa/41',
      contractCode: '—',
      seasonName: 'Quanh năm 2026',
      sheet: { status: 'approved', serviceType: 'visa', currency: 'USD', contractId: '', seasonId: '' },
    });
  });

  it('giữ HĐ và mùa khi có; hết hạn thành Hết hiệu lực; cảnh điểm tính VND', () => {
    const row = toDirectSheetRow(
      direct({ serviceType: 'attraction', contractId: 7, contractCode: 'HD-7', seasonId: 3, seasonName: 'Mùa hè', status: 'EXPIRED' }),
    );
    expect(row).toMatchObject({
      contractCode: 'HD-7',
      seasonName: 'Mùa hè',
      href: '/price-sheets/attractions/41',
      sheet: { status: 'expired', currency: 'VND', contractId: '7', seasonId: '3' },
    });
  });

  it('trang nhập giá theo loại NCC', () => {
    expect(directSheetHref({ serviceType: 'visa', supplierId: 5 })).toBe('/price-sheets/visa/5');
    expect(directSheetHref({ serviceType: 'attraction', supplierId: 5 })).toBe('/price-sheets/attractions/5');
  });

  it('tab trạng thái và lọc loại đếm cả dòng trực tiếp', () => {
    const rows = [
      toDirectSheetRow(direct()),
      toDirectSheetRow(direct({ id: 'direct:visa:42:0:0:2025-01-01:2025-12-31', supplierId: 42, status: 'EXPIRED' })),
      toDirectSheetRow(direct({ id: 'direct:attraction:9:0:0:2026-01-01:2026-12-31', serviceType: 'attraction', supplierId: 9 })),
    ];
    expect(countByStatus(rows)).toMatchObject({ all: 3, approved: 2, expired: 1 });
    expect(filterSheetRows(rows, { q: '', season: '', type: 'visa' })).toHaveLength(2);
    expect(filterSheetRows(rows, { q: 'đón khách', season: '', type: '' })).toHaveLength(3);
  });
});
