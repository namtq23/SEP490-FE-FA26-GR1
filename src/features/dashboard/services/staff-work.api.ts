import { today } from '@/lib/clock';
import { DEPARTMENT_LABELS, DEPARTMENT_SERVICE_TYPES } from '@/lib/labels';
import type { User } from '@/features/admin/services/user.types';
import { catalogApi } from '@/features/settings/services/catalog.api';
import { seasonOn } from '@/features/settings/utils/season-utils';
import { priceSheetApi } from '@/features/price-sheets/services/price-sheet.api';
import { RETURN_REASON_LABELS } from '@/features/price-sheets/services/price-sheet.types';
import type { PriceSheetRow } from '@/features/price-sheets/services/price-sheet-view.types';
import { listContracts } from '@/features/suppliers/services/contract.api';
import { supplierApi } from '@/features/suppliers/services/supplier.api';
import { coverageGrid } from '@/features/reports/utils/report-metrics';
import { coverageView } from '../utils/head-work';
import { findMissingSheets, staffWork, type ContractFact, type SheetFact } from '../utils/staff-work';
import { countTasks, tasksSubtitle } from '../utils/task-helpers';
import { staffKpis } from '../utils/dept-kpis';
import type { StaffWork } from './dashboard.types';

/**
 * Nhân viên giá: BE chưa có `/me/work` theo vai trò này (endpoint cũ chỉ dành cho Sale, báo giá) —
 * ghép từ API bảng giá/HĐ/NCC/danh mục sẵn có, cùng cách `managerWork`/`adminWorkFromApi` đang làm.
 * Phiếu khảo sát nháp (`todo` kind `survey_draft`) để trống: BE chưa có API liệt kê theo người khảo
 * sát mà không cần `supplierId` từng NCC.
 */
export async function staffWorkFromApi(user: User): Promise<StaffWork> {
  const day = today();
  const types = user.department ? DEPARTMENT_SERVICE_TYPES[user.department] : [];
  const departmentLabel = user.department ? DEPARTMENT_LABELS[user.department] : 'mọi bộ phận';

  const [sheetRows, contracts, seasons, regions, suppliers] = await Promise.all([
    priceSheetApi.list({}),
    listContracts(),
    catalogApi.listSeasons(),
    catalogApi.listRegions(),
    supplierApi.list({}),
  ]);

  const supplierById = new Map(suppliers.map((s) => [s.supplier.id, s.supplier]));
  const deptRows = sheetRows.filter((r) => types.includes(r.sheet.serviceType));

  const mine = (r: PriceSheetRow) => r.sheet.createdBy === user.id || r.sheet.submittedBy === user.id;
  const returnedMine = deptRows.filter((r) => r.sheet.status === 'returned' && r.sheet.returnInfo && mine(r));
  const byNameEntries = await Promise.all(
    returnedMine.map(async (r) => {
      try {
        const detail = await priceSheetApi.get(r.sheet.id);
        return [r.sheet.id, detail.people[r.sheet.returnInfo!.by] ?? ''] as const;
      } catch {
        return [r.sheet.id, ''] as const;
      }
    }),
  );
  const byNameOf = new Map(byNameEntries);

  const sheets: SheetFact[] = deptRows.map((r) => ({
    id: r.sheet.id,
    supplierName: r.supplierName,
    seasonName: r.seasonName,
    status: r.sheet.status,
    createdBy: r.sheet.createdBy,
    submittedBy: r.sheet.submittedBy,
    updatedAt: r.sheet.updatedAt,
    filled: r.progress.filled,
    total: r.progress.total,
    returnInfo: r.sheet.returnInfo && {
      reasonLabel: RETURN_REASON_LABELS[r.sheet.returnInfo.reason],
      note: r.sheet.returnInfo.note,
      byName: byNameOf.get(r.sheet.id) || 'Quản lý',
      at: r.sheet.returnInfo.at,
      flaggedCount: r.sheet.returnInfo.flaggedCellIds.length,
    },
  }));

  const sheetKeys = new Set(deptRows.map((r) => `${r.sheet.contractId}:${r.sheet.seasonId}`));
  const contractFacts: ContractFact[] = contracts
    .filter((c) => types.includes(supplierById.get(c.supplierId)?.type as (typeof types)[number]))
    .map((c) => ({
      id: c.id,
      code: c.code,
      supplierId: c.supplierId,
      supplierName: supplierById.get(c.supplierId)?.name ?? '',
      status: c.status,
      validFrom: c.validFrom,
      validTo: c.validTo,
    }));
  const missing = findMissingSheets(contractFacts, seasons, sheetKeys, day);

  const work = staffWork({ sheets, missing, surveys: [], userId: user.id, day });

  const season = seasonOn(seasons, day);
  const cov = season
    ? coverageView(
        coverageGrid({
          suppliers: suppliers.map((s) => s.supplier),
          sheets: sheetRows.map((r) => r.sheet),
          regions,
          seasons: [season],
          serviceTypes: types,
        }),
        season,
        regions,
        departmentLabel,
      )
    : null;

  return {
    role: 'staff',
    subtitle: tasksSubtitle(countTasks(work.todo, work.missing)),
    kpis: staffKpis(
      deptRows.map((r) => r.sheet),
      user.id,
      cov,
      day,
    ),
    ...work,
    coverage: cov,
  };
}
