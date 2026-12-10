import type { Currency, Id, ServiceType } from '@/types/common';
import type { ContractView } from '@/features/suppliers/services/supplier-view.types';
import type { AddendumSheet, CopySource, PriceSheetRow } from './price-sheet-view.types';
import type {
  ApprovalAction,
  ApprovalHistory,
  CreatePriceSheetInput,
  PriceCell,
  PriceCellPatch,
  PriceSheet,
  PriceSheetFilter,
  PriceSheetStatus,
  ReturnReason,
  SheetFile,
} from './price-sheet.types';
import type { SaveCellsMeta } from './price-sheet.service';
import { ALL_MARKETS_SEGMENT_ID } from '../utils/all-markets';

export type ApiPriceSheetStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'RETURNED' | 'EXPIRED';
type ApiContractStatus = 'UPCOMING' | 'ACTIVE' | 'EXPIRING' | 'EXPIRED';

const STATUS_FROM_BE: Record<ApiPriceSheetStatus, PriceSheetStatus> = {
  DRAFT: 'draft',
  PENDING: 'pending',
  APPROVED: 'approved',
  RETURNED: 'returned',
  EXPIRED: 'expired',
};
const STATUS_TO_BE: Record<PriceSheetStatus, ApiPriceSheetStatus> = {
  draft: 'DRAFT',
  pending: 'PENDING',
  approved: 'APPROVED',
  returned: 'RETURNED',
  expired: 'EXPIRED',
};

/** HĐ chưa tới ngày hiệu lực vẫn dùng được (giống contract.mapper.ts). */
const CONTRACT_STATUS: Record<ApiContractStatus, ContractView['status']> = {
  UPCOMING: 'active',
  ACTIVE: 'active',
  EXPIRING: 'expiring',
  EXPIRED: 'expired',
};

/** `PriceSheet` của BE (`price-sheets.schemas.ts` PriceSheetSchema). */
export interface ApiPriceSheet {
  id: number;
  supplierId: number;
  priceContractId: number;
  /** Phụ lục offer của HĐ nguyên tắc mà bảng giá này thuộc về; NULL = bảng giá của chính HĐ. */
  contractAddendumId: number | null;
  seasonId: number;
  serviceType: ServiceType;
  currencyCode: string;
  version: number;
  previousVersionId: number | null;
  status: ApiPriceSheetStatus;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  submittedBy: number | null;
  submittedAt: string | null;
  approvedBy: number | null;
  approvedAt: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  approvalNote: string | null;
  returnReason: ReturnReason | null;
  returnNote: string | null;
  returnBy: number | null;
  returnAt: string | null;
  /** File bảng giá NCC gửi về (Cloudinary) — BE chỉ lưu URL. */
  documentUrl: string | null;
}

const MIME_BY_EXT: Record<string, SheetFile['mimeType']> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

/**
 * BE chỉ lưu URL nên tên/loại file suy ra từ đuôi đường dẫn (giống `contract.mapper.ts`);
 * dung lượng và số trang không có trong CSDL nên để 0/1.
 */
export function toSheetFile(documentUrl: string | null): SheetFile | undefined {
  if (!documentUrl) return undefined;
  const name = decodeURIComponent(documentUrl.split('/').pop()?.split('?')[0] || 'bang-gia.pdf');
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return { name, sizeBytes: 0, pages: 1, mimeType: MIME_BY_EXT[ext] ?? 'application/pdf', url: documentUrl };
}

export function toPriceSheet(s: ApiPriceSheet): PriceSheet {
  return {
    id: String(s.id),
    supplierId: String(s.supplierId),
    contractId: String(s.priceContractId),
    addendumId: s.contractAddendumId != null ? String(s.contractAddendumId) : undefined,
    seasonId: String(s.seasonId),
    serviceType: s.serviceType,
    currency: s.currencyCode as Currency,
    version: s.version,
    status: STATUS_FROM_BE[s.status],
    previousVersionId: s.previousVersionId != null ? String(s.previousVersionId) : undefined,
    createdBy: String(s.createdBy),
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    submittedBy: s.submittedBy != null ? String(s.submittedBy) : undefined,
    submittedAt: s.submittedAt ?? undefined,
    approvedBy: s.approvedBy != null ? String(s.approvedBy) : undefined,
    approvedAt: s.approvedAt ?? undefined,
    effectiveFrom: s.effectiveFrom ?? undefined,
    effectiveTo: s.effectiveTo ?? undefined,
    approvalNote: s.approvalNote ?? undefined,
    returnInfo: s.returnReason
      ? {
          reason: s.returnReason,
          note: s.returnNote ?? '',
          flaggedCellIds: [],
          by: s.returnBy != null ? String(s.returnBy) : '',
          at: s.returnAt ?? '',
        }
      : undefined,
    file: toSheetFile(s.documentUrl),
  };
}

export const toCreatePriceSheetBody = (input: CreatePriceSheetInput) => ({
  ...(input.file?.url ? { documentUrl: input.file.url } : {}),
  ...(input.contractFile !== undefined ? { contractDocumentUrl: input.contractFile?.url ?? null } : {}),
  supplierId: Number(input.supplierId),
  contractId: Number(input.contractId),
  addendumId: input.addendumId ? Number(input.addendumId) : undefined,
  seasonId: Number(input.seasonId),
});

export const toPriceSheetQuery = (filter?: PriceSheetFilter) => ({
  status: filter?.status ? STATUS_TO_BE[filter.status] : undefined,
  serviceType: filter?.serviceType,
  seasonId: filter?.seasonId ? Number(filter.seasonId) : undefined,
  supplierId: filter?.supplierId ? Number(filter.supplierId) : undefined,
  search: filter?.search,
  // Danh sách và tab trạng thái đếm phía FE nên lấy tối đa một trang lớn thay vì 20 dòng mặc định.
  pageSize: 100,
});

/** Dòng danh sách bảng giá / hàng đợi duyệt (`PriceSheetListItem` của BE). */
export interface ApiPriceSheetListItem {
  sheet: ApiPriceSheet;
  supplierName: string;
  supplierCode: string;
  supplierCountryId: number | null;
  contractCode: string;
  contractStatus: ApiContractStatus;
  addendumLabel: string | null;
  seasonName: string;
  progress: { filled: number; total: number };
}

export function toPriceSheetRow(r: ApiPriceSheetListItem): PriceSheetRow {
  return {
    sheet: toPriceSheet(r.sheet),
    supplierName: r.supplierName,
    supplierCode: r.supplierCode,
    regionId: r.supplierCountryId != null ? String(r.supplierCountryId) : '',
    contractCode: r.contractCode,
    contractStatus: CONTRACT_STATUS[r.contractStatus],
    addendumLabel: r.addendumLabel ?? undefined,
    seasonName: r.seasonName,
    progress: r.progress,
  };
}

/** Ô giá (`PriceSheetCellSchema` của BE) — `serviceItemId` là cột sinh gộp 5 cột dịch vụ gốc. */
export interface ApiPriceCell {
  id: number;
  priceSheetId: number;
  /** NULL = áp mọi thị trường (bảng giá nhà hàng) — FE đổi thành cột giả ALL_MARKETS_SEGMENT_ID. */
  marketSegmentId: number | null;
  serviceItemId: number | null;
  commonPrice: number | null;
  offerPrice: number | null;
  singleSupplement: number | null;
  focPaidQuantity: number | null;
  focFreeQuantity: number | null;
  extraKmPrice: number | null;
  vehicleTypeId?: number | null;
  note: string | null;
  updatedAt: string;
}

export function toPriceCell(c: ApiPriceCell, currency: Currency): PriceCell {
  return {
    id: String(c.id),
    sheetId: String(c.priceSheetId),
    serviceItemId: String(c.serviceItemId),
    segmentId: c.marketSegmentId == null ? ALL_MARKETS_SEGMENT_ID : String(c.marketSegmentId),
    currency,
    commonPrice: c.commonPrice,
    offerPrice: c.offerPrice,
    singleSupplement: c.singleSupplement,
    focPolicy:
      c.focPaidQuantity != null && c.focFreeQuantity != null
        ? { paid: c.focPaidQuantity, free: c.focFreeQuantity }
        : null,
    extraKmPrice: c.extraKmPrice,
    vehicleTypeId: c.vehicleTypeId ?? null,
    note: c.note ?? undefined,
  };
}

/**
 * Meta kèm theo lượt lưu ô (sao chép mùa, nhập Excel) — BE nhận id dạng số, FE giữ id dạng chuỗi
 * nên phải đổi trước khi gửi, nếu không BE trả 400 "Dữ liệu gửi lên không hợp lệ".
 */
export function toSaveCellsMetaBody(meta?: SaveCellsMeta) {
  if (!meta) return undefined;
  return {
    action: meta.action,
    sourceSeasonId: meta.sourceSeasonId === undefined ? undefined : Number(meta.sourceSeasonId),
    sourceSheetId: meta.sourceSheetId === undefined ? undefined : Number(meta.sourceSheetId),
    percent: meta.percent,
  };
}

/** Body lưu 1 ô giá — chỉ gửi trường người dùng thực sự đã sửa (patch từng phần). */
export function toPriceCellPatchBody(p: PriceCellPatch) {
  const body: Record<string, unknown> = {
    // Cột giả "áp mọi thị trường" → NULL; BE chặn nếu bảng giá nhà hàng còn gửi phân khúc thật.
    marketSegmentId: p.segmentId === ALL_MARKETS_SEGMENT_ID ? null : Number(p.segmentId),
    serviceItemId: Number(p.serviceItemId),
  };
  if ('commonPrice' in p) body.commonPrice = p.commonPrice;
  if ('offerPrice' in p) body.offerPrice = p.offerPrice;
  if ('singleSupplement' in p) body.singleSupplement = p.singleSupplement;
  if ('focPolicy' in p) {
    body.focPaidQuantity = p.focPolicy?.paid ?? null;
    body.focFreeQuantity = p.focPolicy?.free ?? null;
  }
  if ('extraKmPrice' in p) body.extraKmPrice = p.extraKmPrice;
  if ('vehicleTypeId' in p) body.vehicleTypeId = p.vehicleTypeId;
  if ('note' in p) body.note = p.note ?? null;
  return body;
}

/** Lịch sử thao tác (`PriceSheetHistorySchema` của BE). */
export interface ApiApprovalHistory {
  id: number;
  priceSheetId: number;
  action: ApprovalAction;
  actorId: number;
  at: string;
  note: string | null;
  reason: ReturnReason | null;
  cellCount: number | null;
  sourceSeasonId: number | null;
  percent: number | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
}

export function toApprovalHistory(h: ApiApprovalHistory): ApprovalHistory {
  return {
    id: String(h.id),
    sheetId: String(h.priceSheetId),
    action: h.action,
    actorId: String(h.actorId),
    at: h.at,
    note: h.note ?? undefined,
    reason: h.reason ?? undefined,
    cellCount: h.cellCount ?? undefined,
    sourceSeasonId: h.sourceSeasonId != null ? String(h.sourceSeasonId) : undefined,
    percent: h.percent ?? undefined,
    effectiveFrom: h.effectiveFrom ?? undefined,
    effectiveTo: h.effectiveTo ?? undefined,
  };
}

/** Nguồn sao chép (`CopySourceSchema` của BE). */
export interface ApiCopySource {
  sheetId: number;
  seasonId: number;
  seasonName: string;
  contractId: number;
  contractCode: string;
  /** Nhãn phụ lục offer (`PL-02 · v3`) nếu bảng nguồn thuộc phụ lục — để phân biệt khi sao chép. */
  addendumLabel: string | null;
  version: number;
  status: ApiPriceSheetStatus;
  cellCount: number;
}

export function toCopySource(c: ApiCopySource): CopySource {
  return {
    sheetId: String(c.sheetId),
    seasonId: String(c.seasonId),
    seasonName: c.seasonName,
    contractId: String(c.contractId),
    contractCode: c.contractCode,
    addendumLabel: c.addendumLabel ?? undefined,
    version: c.version,
    status: STATUS_FROM_BE[c.status],
    cellCount: c.cellCount,
  };
}

/** Một đợt offer của HĐ nguyên tắc (`PriceSheetAddendumSheet` của BE). */
export interface ApiAddendumSheet {
  sheetId: number;
  seasonId: number;
  seasonName: string;
  version: number;
  addendumId: number;
  addendumNumber: string;
  addendumKind: string;
  addendumVersion: number;
  validFrom: string;
  validTo: string;
  status: ApiPriceSheetStatus;
  cellCount: number;
}

export function toAddendumSheet(a: ApiAddendumSheet): AddendumSheet {
  return {
    sheetId: String(a.sheetId),
    seasonId: String(a.seasonId),
    seasonName: a.seasonName,
    version: a.version,
    addendumId: String(a.addendumId),
    addendumNumber: a.addendumNumber,
    addendumKind: a.addendumKind,
    addendumVersion: a.addendumVersion,
    validFrom: a.validFrom,
    validTo: a.validTo,
    status: STATUS_FROM_BE[a.status],
    cellCount: a.cellCount,
  };
}

/** Chi tiết bảng giá (`PriceSheetDetailSchema` của BE) — phần FE tự ghép thêm supplier/contract/season/people. */
export interface ApiPriceSheetDetail {
  sheet: ApiPriceSheet;
  cells: ApiPriceCell[];
  previous: { sheet: ApiPriceSheet; seasonId: number; cells: ApiPriceCell[] } | null;
  history: ApiApprovalHistory[];
  /** Tên đầy đủ theo id người dùng, BE tự ghép (không cần quyền user.admin). */
  people: Record<string, string>;
}

/** 'system' = Hệ thống (giống peopleOf của mock); tên người thật đã do BE ghép sẵn. */
export function peopleMap(people: Record<string, string>): Record<Id, string> {
  return { system: 'Hệ thống', ...people };
}
