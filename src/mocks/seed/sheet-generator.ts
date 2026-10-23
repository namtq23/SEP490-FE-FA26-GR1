import { intersectRange } from '@/lib/dates';
import { roundPrice } from '@/lib/money';
import type { MarketSegment, Season } from '@/features/settings/services/catalog.types';
import type { PriceContract } from '@/features/suppliers/services/contract.types';
import type {
  ApprovalHistory,
  PriceCell,
  PriceSheet,
  PriceSheetStatus,
  ReturnReason,
  SheetFile,
} from '@/features/price-sheets/services/price-sheet.types';
import type { SupplierSeed } from './seed-types';

/** Hệ số giá theo phân khúc (so với Đông Á) và theo mùa (so với Thu–Đông 2026). */
const SEGMENT_FACTOR: Record<string, number> = { EAST_ASIA: 1, EU_US: 1.04, SEA_DOM: 0.97, INDIA_ME: 1.02 };
const SEASON_FACTOR: Record<string, number> = {
  'ss-td25': 0.92,
  'ss-td26': 1,
  'ss-tet27': 1.22,
  'ss-xuan27': 1.08,
  'ss-he27': 1.12,
};

export interface SheetSpec {
  id: string;
  supplierId: string;
  contractId: string;
  /** Phụ lục offer của HĐ nguyên tắc mà bảng giá thuộc về (BE-PRC-29). */
  addendumId?: string;
  seasonId: string;
  status: PriceSheetStatus;
  version?: number;
  /** Ghi đè hệ số mùa. */
  factor?: number;
  /** Nháp dở: chỉ N ô đầu có giá. */
  fill?: number;
  createdBy: string;
  createdAt: string;
  submittedBy?: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  approvalNote?: string;
  copiedFrom?: { seasonId: string; percent: number };
  /** Bỏ phụ thu phòng đơn của một mục (vd Ocean Suite thiếu PT đơn). */
  dropSingleSupplement?: string[];
  /** Ghi đè một ô: [mã mục, mã phân khúc, giá chung, offer]. */
  overrides?: [string, string, number, number | null][];
  /** Có file bảng giá NCC gửi về (metadata, chưa có URL thật như file scan HĐ trong dữ liệu mẫu). */
  sheetFile?: boolean;
  returnInfo?: { reason: ReturnReason; note: string; flagged: [string, string][]; by: string; at: string };
}

export interface GeneratedSheets {
  sheets: PriceSheet[];
  cells: PriceCell[];
  history: ApprovalHistory[];
}

/** File bảng giá NCC gửi về trong dữ liệu mẫu: chỉ metadata, không URL (giống file scan HĐ). */
const sheetFileFor = (contractCode: string, seasonName: string): SheetFile => ({
  name: `BangGia_${contractCode}_${seasonName.replace(/[\s–—]+/g, '-')}.pdf`,
  sizeBytes: 1_248_576,
  pages: 4,
  mimeType: 'application/pdf',
});

export function generateSheets(
  specs: SheetSpec[],
  suppliers: SupplierSeed[],
  contracts: PriceContract[],
  seasons: Season[],
  segments: MarketSegment[],
): GeneratedSheets {
  const out: GeneratedSheets = { sheets: [], cells: [], history: [] };
  for (const spec of specs) {
    const seed = suppliers.find((s) => s.supplier.id === spec.supplierId);
    const contract = contracts.find((c) => c.id === spec.contractId);
    const season = seasons.find((s) => s.id === spec.seasonId);
    if (!seed || !contract || !season) throw new Error(`Seed bảng giá ${spec.id} tham chiếu sai`);
    const factor = spec.factor ?? SEASON_FACTOR[spec.seasonId] ?? 1;
    const range = intersectRange(contract.validFrom, contract.validTo, season.startDate, season.endDate);
    const approvedLike = spec.status === 'approved' || spec.status === 'expired';

    const sheet: PriceSheet = {
      id: spec.id,
      supplierId: spec.supplierId,
      contractId: spec.contractId,
      addendumId: spec.addendumId,
      seasonId: spec.seasonId,
      serviceType: seed.supplier.type,
      currency: seed.currency,
      version: spec.version ?? 1,
      status: spec.status,
      createdBy: spec.createdBy,
      createdAt: spec.createdAt,
      updatedAt: spec.approvedAt ?? spec.returnInfo?.at ?? spec.submittedAt ?? spec.createdAt,
      submittedBy: spec.submittedBy,
      submittedAt: spec.submittedAt,
      approvedBy: approvedLike ? spec.approvedBy : undefined,
      approvedAt: approvedLike ? spec.approvedAt : undefined,
      effectiveFrom: approvedLike ? range?.from : undefined,
      effectiveTo: approvedLike ? range?.to : undefined,
      approvalNote: spec.approvalNote,
      file: spec.sheetFile ? sheetFileFor(contract.code, season.name) : undefined,
    };

    let index = 0;
    const flaggedIds: string[] = [];
    for (const item of seed.items) {
      for (const seg of segments) {
        index += 1;
        if (spec.fill !== undefined && index > spec.fill) continue;
        const p = item.pricing;
        const k = (SEGMENT_FACTOR[seg.code] ?? 1) * factor;
        const net = roundPrice(p.base * k, seed.currency);
        const override = spec.overrides?.find(
          ([code, segCode]) => code === item.code && segCode === seg.code,
        );
        const id = `${spec.id}__${item.id.replace('svc-', '')}__${seg.code}`;
        out.cells.push({
          id,
          sheetId: spec.id,
          serviceItemId: item.id,
          segmentId: seg.id,
          currency: seed.currency,
          commonPrice: override
            ? override[2]
            : p.offerPct
              ? roundPrice(net / (1 - p.offerPct), seed.currency)
              : net,
          offerPrice: override ? override[3] : p.offerPct ? net : null,
          singleSupplement:
            p.ss && !spec.dropSingleSupplement?.includes(item.code)
              ? roundPrice(p.ss * k, seed.currency)
              : null,
          focPolicy: p.foc ?? null,
          extraKmPrice: p.km ?? null,
        });
        if (spec.returnInfo?.flagged.some(([code, segCode]) => code === item.code && segCode === seg.code))
          flaggedIds.push(id);
      }
    }
    if (spec.returnInfo) {
      const r = spec.returnInfo;
      sheet.returnInfo = { reason: r.reason, note: r.note, flaggedCellIds: flaggedIds, by: r.by, at: r.at };
    }
    out.sheets.push(sheet);
    out.history.push(...historyFor(spec, sheet, index));
  }
  return out;
}

function historyFor(spec: SheetSpec, sheet: PriceSheet, cellCount: number): ApprovalHistory[] {
  const h: ApprovalHistory[] = [];
  const add = (entry: Omit<ApprovalHistory, 'id' | 'sheetId'>) =>
    h.push({ id: `ah-${spec.id}-${h.length + 1}`, sheetId: spec.id, ...entry });
  if (spec.copiedFrom) {
    add({
      action: 'copied',
      actorId: spec.createdBy,
      at: spec.createdAt,
      sourceSeasonId: spec.copiedFrom.seasonId,
      percent: spec.copiedFrom.percent,
      cellCount,
    });
  } else {
    add({ action: 'created', actorId: spec.createdBy, at: spec.createdAt });
  }
  if (spec.submittedAt && spec.submittedBy) {
    add({
      action: 'submitted',
      actorId: spec.submittedBy,
      at: spec.submittedAt,
      cellCount: spec.fill ?? cellCount,
    });
  }
  if (spec.returnInfo) {
    add({
      action: 'returned',
      actorId: spec.returnInfo.by,
      at: spec.returnInfo.at,
      reason: spec.returnInfo.reason,
      note: spec.returnInfo.note,
    });
  }
  if (spec.approvedAt && spec.approvedBy && (spec.status === 'approved' || spec.status === 'expired')) {
    add({
      action: 'approved',
      actorId: spec.approvedBy,
      at: spec.approvedAt,
      note: spec.approvalNote,
      effectiveFrom: sheet.effectiveFrom,
      effectiveTo: sheet.effectiveTo,
    });
  }
  if (spec.status === 'expired' && sheet.effectiveTo) {
    add({ action: 'expired', actorId: 'system', at: `${sheet.effectiveTo}T17:00:00.000Z` });
  }
  return h;
}
