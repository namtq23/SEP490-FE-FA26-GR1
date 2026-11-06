import type { PermissionMatrix } from '@/lib/permission-matrix';
import type { AuditLog } from '@/features/admin/services/audit.types';
import type { User } from '@/features/admin/services/user.types';
import type { Notification } from '@/features/notifications/services/notification.types';
import type {
  ApprovalHistory,
  PriceCell,
  PriceSheet,
} from '@/features/price-sheets/services/price-sheet.types';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import type { PriceException, PriceRule, SharedRule } from '@/features/rules/services/rule.types';
import type {
  ContractKindItem,
  MarketSegment,
  Region,
  Season,
  StarTier,
  VehicleRegion,
} from '@/features/settings/services/catalog.types';
import type { ContractAddendum, PriceContract } from '@/features/suppliers/services/contract.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { Supplier } from '@/features/suppliers/services/supplier.types';
import type { Survey, SurveyCriterion } from '@/features/surveys/services/survey.types';

/** Toàn bộ kho mock (một bản, lưu localStorage). Mỗi khoá là một "bảng". */
export interface MockDb {
  users: User[];
  permissionMatrix: PermissionMatrix;
  regions: Region[];
  vehicleRegions: VehicleRegion[];
  seasons: Season[];
  segments: MarketSegment[];
  starTiers: StarTier[];
  contractKinds: ContractKindItem[];
  suppliers: Supplier[];
  serviceItems: ServiceItem[];
  contracts: PriceContract[];
  /** Phụ lục HĐ — các đợt offer của HĐ nguyên tắc, chia version (BE-PRC-29). */
  contractAddenda: ContractAddendum[];
  priceSheets: PriceSheet[];
  priceCells: PriceCell[];
  approvalHistory: ApprovalHistory[];
  rules: PriceRule[];
  exceptions: PriceException[];
  sharedRules: SharedRule[];
  quotations: Quotation[];
  surveyCriteria: SurveyCriterion[];
  surveys: Survey[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  /** Bộ đếm sinh mã (BG-2026-xxxx, QT-xxx…). */
  counters: Record<string, number>;
}

export type MockTable = keyof MockDb;
