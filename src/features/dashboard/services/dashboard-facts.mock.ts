import type { MockDb } from '@/mocks/db.types';
import { userName } from '@/mocks/effects';
import type { Id, ServiceType } from '@/types/common';
import type { User } from '@/features/admin/services/user.types';
import { conflictItems } from '@/features/approvals/utils/review';
import { toDetail, toRow } from '@/features/price-sheets/services/price-sheet-views.mock';
import { RETURN_REASON_LABELS } from '@/features/price-sheets/services/price-sheet.types';
import { buildCellFlags, countConflicts } from '@/features/price-sheets/utils/cell-flags';
import { matrixColumns } from '@/features/price-sheets/utils/matrix-columns';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import { computeQuotation } from '@/features/quotes/utils/pricing';
import { buildPricingContext } from '@/features/rules/utils/pricing-context';
import { toContractView } from '@/features/suppliers/services/supplier-views.mock';
import {
  unscoredCount,
  VERDICT_LABELS,
  verdictOf,
  weightedScore,
} from '@/features/surveys/utils/survey-score';
import type { QuoteFact } from '../utils/seller-work';
import type { ContractFact, SheetFact, SurveyDraftFact } from '../utils/staff-work';
import type { ContractExpiryFact, PendingSheetFact, SurveyReviewFact } from '../utils/manager-work';

/** Nối dữ liệu kho mock thành "facts" cho bộ suy việc thuần (giả lập phép nối phía backend). */

type Db = Readonly<MockDb>;

const supplierName = (db: Db, id: Id) => db.suppliers.find((s) => s.id === id)?.name ?? '';
const fullName = (db: Db, id: Id | undefined) =>
  db.users.find((u) => u.id === id)?.name ?? userName(db as MockDb, id);

/** Báo giá của Sale; nháp được tính lại để gắn cảnh báo lãi gộp dưới sàn. */
export function quoteFacts(db: Db, quotes: Quotation[]): QuoteFact[] {
  return quotes.map((q) => {
    let pricePerPaxUsd = q.totalsSnapshot?.pricePerPaxUsd ?? null;
    let marginWarning: string | undefined;
    if (q.status === 'draft' || pricePerPaxUsd === null) {
      try {
        const ctx = buildPricingContext({
          rules: db.rules,
          exceptions: db.exceptions,
          sharedRules: db.sharedRules,
          seasons: db.seasons,
          onDate: q.departureDate,
        });
        const calc = computeQuotation(q, ctx);
        pricePerPaxUsd ??= calc.totals.pricePerPaxUsd;
        const w = calc.warnings.find((x) => x.code === 'margin_below_floor');
        if (q.status === 'draft' && w) marginWarning = w.detail ? `${w.message} · ${w.detail}` : w.message;
      } catch {
        /* báo giá thiếu dữ liệu tính — bỏ qua cảnh báo */
      }
    }
    return {
      id: q.id,
      code: q.code,
      revision: q.revision,
      partnerName: q.partnerName,
      tourName: q.tourName,
      status: q.status,
      departureDate: q.departureDate,
      pax: q.pax,
      groupFoc: q.groupFoc,
      updatedAt: q.updatedAt,
      sentAt: q.sentAt,
      pricePerPaxUsd,
      marginWarning,
    };
  });
}

export function sheetFacts(db: Db, types: ServiceType[]): SheetFact[] {
  return db.priceSheets
    .filter((s) => types.includes(s.serviceType))
    .map((raw) => {
      const row = toRow(db, raw);
      const r = row.sheet.returnInfo;
      return {
        id: row.sheet.id,
        supplierName: row.supplierName,
        seasonName: row.seasonName,
        status: row.sheet.status,
        createdBy: row.sheet.createdBy,
        submittedBy: row.sheet.submittedBy,
        updatedAt: row.sheet.updatedAt,
        filled: row.progress.filled,
        total: row.progress.total,
        returnInfo: r && {
          reasonLabel: RETURN_REASON_LABELS[r.reason],
          note: r.note,
          byName: fullName(db, r.by),
          at: r.at,
          flaggedCount: r.flaggedCellIds.length,
        },
      };
    });
}

export function contractFacts(db: Db, types: ServiceType[]): (ContractFact & ContractExpiryFact)[] {
  return db.contracts.flatMap((c) => {
    const supplier = db.suppliers.find((s) => s.id === c.supplierId);
    if (!supplier || !types.includes(supplier.type)) return [];
    const view = toContractView(c);
    return [
      {
        id: c.id,
        code: c.code,
        supplierId: c.supplierId,
        supplierName: supplier.name,
        status: view.status,
        validFrom: c.validFrom,
        validTo: c.validTo,
        daysLeft: view.daysLeft,
      },
    ];
  });
}

export function surveyDraftFacts(db: Db, user: User): SurveyDraftFact[] {
  return db.surveys
    .filter((s) => s.status === 'draft' && s.surveyorId === user.id)
    .map((s) => ({
      id: s.id,
      supplierId: s.supplierId,
      supplierName: supplierName(db, s.supplierId),
      surveyDate: s.surveyDate,
      scored: db.surveyCriteria.length - unscoredCount(s.scores, db.surveyCriteria),
      total: db.surveyCriteria.length,
      updatedAt: s.updatedAt,
    }));
}

export function surveyReviewFacts(db: Db): SurveyReviewFact[] {
  return db.surveys
    .filter((s) => s.status === 'submitted')
    .map((s) => {
      const score = weightedScore(s.scores, db.surveyCriteria);
      return {
        id: s.id,
        supplierId: s.supplierId,
        supplierName: supplierName(db, s.supplierId),
        surveyorName: fullName(db, s.surveyorId),
        submittedAt: s.submittedAt,
        score,
        verdictLabel: score === null ? null : VERDICT_LABELS[verdictOf(score)],
      };
    });
}

/** Bảng Chờ duyệt của bộ phận, kèm số ô lệch như hàng đợi duyệt. */
export function pendingSheetFacts(db: Db, types: ServiceType[] | null): PendingSheetFact[] {
  return db.priceSheets
    .filter((s) => s.status === 'pending' && (!types || types.includes(s.serviceType)))
    .map((raw) => {
      const row = toRow(db, raw);
      const detail = toDetail(db, raw);
      const flags = buildCellFlags(detail.cells, detail.previous?.cells ?? []);
      const first = conflictItems(detail, matrixColumns(detail.segments), flags)[0];
      return {
        id: raw.id,
        supplierName: row.supplierName,
        seasonName: row.seasonName,
        cellTotal: row.progress.total,
        submitterName: fullName(db, raw.submittedBy ?? raw.createdBy),
        submittedAt: raw.submittedAt,
        conflictCount: countConflicts(flags),
        firstConflict: first && { label: first.label, text: first.text },
      };
    });
}
