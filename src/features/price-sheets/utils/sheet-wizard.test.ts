import { describe, expect, it } from 'vitest';
import type { Season } from '@/features/settings/services/catalog.types';
import type { ContractView, SupplierSummary } from '@/features/suppliers/services/supplier-view.types';
import { firstFreeSeason, wizardContracts, wizardSeasons, wizardSuppliers } from './sheet-wizard';

const summary = (id: string, name: string, type: 'hotel' | 'vehicle', status = 'active') =>
  ({ supplier: { id, name, type, status } }) as unknown as SupplierSummary;

const contract = (
  id: string,
  status: ContractView['status'],
  validFrom = '2026-10-01',
  validTo = '2027-09-30',
) => ({ id, code: id.toUpperCase(), status, validFrom, validTo }) as ContractView;

const season = (id: string, startDate: string, endDate: string) =>
  ({ id, name: id, startDate, endDate }) as Season;

describe('Tạo bảng giá — bước NCC › HĐ › Mùa', () => {
  it('NCC chỉ gồm loại người dùng được sửa (null = mọi loại), bỏ NCC ngưng', () => {
    const list = [
      summary('a', 'Sơn Trà', 'vehicle'),
      summary('b', 'Furama', 'hotel'),
      summary('c', 'Cũ', 'hotel', 'inactive'),
    ];
    expect(wizardSuppliers(list, ['hotel']).map((s) => s.supplier.id)).toEqual(['b']);
    expect(wizardSuppliers(list, null).map((s) => s.supplier.id)).toEqual(['b', 'a']);
  });

  it('HĐ Hết hạn vô hiệu; Đang đàm phán chỉ lưu nháp; Hiệu lực lên đầu', () => {
    const opts = wizardContracts([
      contract('old', 'expired', '2025-01-01', '2025-12-31'),
      contract('neg', 'negotiating'),
      contract('act', 'active'),
    ]);
    expect(opts.map((o) => o.contract.id)).toEqual(['act', 'neg', 'old']);
    expect(opts[1].hint).toBe('chỉ lưu nháp');
    expect(opts[2].disabled).toBe(true);
  });

  it('mùa đã có bảng → mở bảng đã có; mùa ngoài hiệu lực HĐ vô hiệu', () => {
    const seasons = [
      season('td25', '2025-10-01', '2025-12-19'),
      season('td26', '2026-10-01', '2026-12-19'),
      season('tet27', '2026-12-20', '2027-02-15'),
    ];
    const opts = wizardSeasons(seasons, contract('fur', 'active'), [
      { id: 'sh1', contractId: 'fur', seasonId: 'tet27', status: 'returned' },
      { id: 'sh0', contractId: 'fur', seasonId: 'td26', status: 'expired' },
    ]);
    expect(opts[0]).toMatchObject({ disabled: true, reason: 'Ngoài hiệu lực HĐ' });
    expect(opts[1].existingSheetId).toBeUndefined();
    expect(opts[2].existingSheetId).toBe('sh1');
    expect(firstFreeSeason(opts)?.season.id).toBe('td26');
  });

  it('mùa Đã tắt không có trong bộ chọn', () => {
    const seasons = [
      season('td26', '2026-10-01', '2026-12-19'),
      { ...season('le26', '2026-12-01', '2026-12-31'), disabled: true },
    ];
    expect(wizardSeasons(seasons, contract('fur', 'active'), []).map((o) => o.season.id)).toEqual(['td26']);
  });
});
