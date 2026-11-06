import { DEFAULT_PERMISSION_MATRIX } from '@/lib/permission-matrix';
import { computeQuotation } from '@/features/quotes/utils/pricing';
import { buildPricingContext } from '@/features/rules/utils/pricing-context';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { MockDb } from '../db.types';
import { SEED_AUDIT_LOGS } from './audit-logs';
import {
  SEED_CONTRACT_KINDS,
  SEED_REGIONS,
  SEED_SEASONS,
  SEED_SEGMENTS,
  SEED_STAR_TIERS,
  SEED_SURVEY_CRITERIA,
  SEED_VEHICLE_REGIONS,
} from './catalog';
import { SEED_ADDENDA, SEED_CONTRACTS } from './contracts';
import { HOTEL_SEEDS } from './hotels';
import { SEED_NOTIFICATIONS } from './notifications';
import { SHEET_SPECS } from './price-sheets';
import { buildQuote } from './quote-builder';
import { QUOTE_SPECS } from './quotations';
import { QUOTE_SPECS_2 } from './quotations-2';
import { SEED_EXCEPTIONS, SEED_RULES } from './rules';
import type { SeedItem } from './seed-types';
import { SEED_SHARED_RULES } from './shared-rules';
import { generateSheets } from './sheet-generator';
import { ATTRACTION_SEEDS, RESTAURANT_SEEDS, VEHICLE_SEEDS, VISA_SEEDS } from './suppliers-other';
import { SEED_SURVEYS } from './surveys';
import { SEED_USERS } from './users';

/** Tăng khi đổi cấu trúc/nội dung seed → kho localStorage cũ tự khôi phục lại. */
export const SEED_VERSION = 4;

export const SUPPLIER_SEEDS = [
  ...HOTEL_SEEDS,
  ...VEHICLE_SEEDS,
  ...RESTAURANT_SEEDS,
  ...ATTRACTION_SEEDS,
  ...VISA_SEEDS,
];

function stripPricing(item: SeedItem): ServiceItem {
  const { pricing, ...rest } = item;
  void pricing;
  return rest as ServiceItem;
}

/** Dựng toàn bộ dữ liệu mẫu (thuần, xác định — gọi lại luôn ra cùng kết quả). */
export function buildSeed(): MockDb {
  const generated = generateSheets(SHEET_SPECS, SUPPLIER_SEEDS, SEED_CONTRACTS, SEED_SEASONS, SEED_SEGMENTS);
  const quoteCtx = {
    suppliers: SUPPLIER_SEEDS,
    generated,
    contracts: SEED_CONTRACTS,
    seasons: SEED_SEASONS,
    segments: SEED_SEGMENTS,
  };
  const quotations = [...QUOTE_SPECS, ...QUOTE_SPECS_2].map((spec) => buildQuote(spec, quoteCtx));

  // Báo giá đã gửi/xác nhận: chốt tổng tại thời điểm gửi để báo cáo dùng.
  for (const q of quotations.filter((x) => x.sentAt)) {
    const ctx = buildPricingContext({
      rules: SEED_RULES,
      exceptions: SEED_EXCEPTIONS,
      sharedRules: SEED_SHARED_RULES,
      seasons: SEED_SEASONS,
      onDate: q.departureDate,
    });
    const t = computeQuotation(q, ctx).totals;
    q.totalsSnapshot = {
      totalCostUsd: t.totalCostUsd,
      totalRevenueUsd: t.totalRevenueUsd,
      grossMarginUsd: t.grossMarginUsd,
      marginPct: t.marginPct,
      pricePerPaxUsd: t.pricePerPaxUsd,
      singleSupplementPerPaxUsd: t.singleSupplementPerPaxUsd,
      capturedAt: q.confirmedAt ?? q.sentAt ?? q.updatedAt,
    };
  }

  return structuredClone({
    users: SEED_USERS,
    permissionMatrix: DEFAULT_PERMISSION_MATRIX,
    regions: SEED_REGIONS,
    vehicleRegions: SEED_VEHICLE_REGIONS,
    seasons: SEED_SEASONS,
    segments: SEED_SEGMENTS,
    starTiers: SEED_STAR_TIERS,
    contractKinds: SEED_CONTRACT_KINDS,
    suppliers: SUPPLIER_SEEDS.map((s) => s.supplier),
    serviceItems: SUPPLIER_SEEDS.flatMap((s) => s.items.map(stripPricing)),
    contracts: SEED_CONTRACTS,
    contractAddenda: SEED_ADDENDA,
    priceSheets: generated.sheets,
    priceCells: generated.cells,
    approvalHistory: generated.history,
    rules: SEED_RULES,
    exceptions: SEED_EXCEPTIONS,
    sharedRules: SEED_SHARED_RULES,
    quotations,
    surveyCriteria: SEED_SURVEY_CRITERIA,
    surveys: SEED_SURVEYS,
    notifications: SEED_NOTIFICATIONS,
    auditLogs: SEED_AUDIT_LOGS,
    counters: { quotation: 148, rule: 6, exception: 2, sharedRule: 4, supplier: 0, contract: 0, survey: 0 },
  });
}
