import type { Id } from '@/types/common';
export type { Id };

export type StarRating = 3 | 4 | 5;
export type FiveStarClass = 'international' | 'local' | 'near-threshold';

export interface ManagerKpiSummary {
  pendingApprovalsCount: number;
  urgentApprovalsCount: number;
  avgApprovalTurnaroundHours: number;
  approvalRatePercent: number;
  activeRulesCount: number;
  activeExceptionsCount: number;
  expiringContractsCount: number;
  hotelCoveragePercent: number;
  totalPartnersCount: number;
}

export interface ManagerPendingApprovalItem extends Record<string, unknown> {
  id: Id;
  sheetCode: string;
  hotelId: Id;
  hotelName: string;
  star: StarRating;
  fiveStarClass?: FiveStarClass;
  area: string;
  seasonId: Id;
  seasonName: string;
  seasonType: 'peak' | 'off-peak';
  seasonYear: number;
  submittedBy: {
    id: Id;
    name: string;
    role: string;
  };
  submittedAt: string;
  waitingHours: number;
  isUrgent: boolean;
  roomCount: number;
  rateOfferCount: number;
  pdfFileName?: string;
  pdfFileSize?: string;
  note?: string;
}

export interface ManagerRuleHealth {
  category: 'markup' | 'surcharge' | 'discount' | 'foc' | 'min_stay';
  categoryName: string;
  activeCount: number;
  totalCount: number;
  exceptionsCount: number;
  expiringExceptionsCount: number;
  icon: string;
  description: string;
}

export interface ManagerSeasonCoverageItem {
  seasonId: Id;
  seasonName: string;
  year: number;
  seasonType: 'peak' | 'off-peak';
  period: string;
  coveragePercent: number;
  approvedSheets: number;
  pendingSheets: number;
  missingSheets: number;
  totalHotels: number;
  targetCoveragePercent: number;
}

export interface ManagerPartnerAlertItem extends Record<string, unknown> {
  id: Id;
  partnerId: Id;
  partnerName: string;
  serviceType: 'restaurant' | 'transport' | 'attraction' | 'hotel' | 'guide';
  tier: 'strategic' | 'preferred' | 'standard';
  alertType: 'expiring_contract' | 'credit_threshold' | 'missing_catalog';
  alertText: string;
  daysRemaining?: number;
  creditLimit?: number;
  creditUsagePercent?: number;
  severity: 'critical' | 'warning' | 'info';
}

export interface ManagerRecentActivityItem extends Record<string, unknown> {
  id: Id;
  type: 'approved' | 'returned' | 'rule_updated' | 'exception_granted' | 'contract_renewed';
  title: string;
  actor: string;
  actorRole: string;
  timestamp: string;
  targetId?: Id;
  targetName: string;
  note?: string;
  statusBadgeVariant: 'success' | 'danger' | 'warning' | 'info' | 'primary';
}

export interface ManagerDashboardData {
  summary: ManagerKpiSummary;
  pendingApprovals: ManagerPendingApprovalItem[];
  ruleHealth: ManagerRuleHealth[];
  seasonCoverage: ManagerSeasonCoverageItem[];
  partnerAlerts: ManagerPartnerAlertItem[];
  recentActivities: ManagerRecentActivityItem[];
}

export interface ManagerDashboardService {
  getDashboardData(timeRange?: 'week' | 'month' | 'quarter'): Promise<ManagerDashboardData>;
  quickApproveSheet(id: Id, comment?: string): Promise<{ success: boolean; id: Id; message: string }>;
  returnSheet(id: Id, reason: string): Promise<{ success: boolean; id: Id; message: string }>;
}
