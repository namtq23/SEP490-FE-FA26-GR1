import type { Id } from '@/types/common';

export type PriceSheetStatus = 'returned' | 'draft' | 'pending' | 'approved';

export interface StaffDashboardSummary {
  returnedCount: number;
  draftCount: number;
  pendingCount: number;
  approvedCount: number;
  totalAssignedHotels: number;
  seasonRateCoveragePercent: number;
  lastUpdatedDate: string;
}

export interface ActionItemPriceSheet {
  id: Id;
  hotelId: Id;
  hotelName: string;
  hotelStar: 3 | 4 | 5;
  fiveStarClass?: 'international' | 'local' | 'near-threshold';
  area: string;
  seasonId: Id;
  seasonName: string;
  status: PriceSheetStatus;
  returnedReason?: string;
  returnedBy?: string;
  returnedAt?: string;
  updatedAt: string;
  totalRooms: number;
  sourcePdfName?: string;
}

export interface SeasonCoverageItem {
  seasonId: Id;
  seasonName: string;
  year: number;
  type: 'peak' | 'off-peak';
  targetHotels: number;
  completedHotels: number;
  percentage: number;
}

export interface RecentActivity {
  id: Id;
  timestamp: string;
  type: 'approved' | 'returned' | 'submitted' | 'expiring_contract' | 'created';
  title: string;
  description: string;
  actorName?: string;
  targetId?: Id;
}

export interface HotelOption {
  id: Id;
  name: string;
  star: 3 | 4 | 5;
  area: string;
}

export interface SeasonOption {
  id: Id;
  name: string;
  year: number;
  type: 'peak' | 'off-peak';
}

export interface QuickCreateInput {
  hotelId: Id;
  seasonId: Id;
  note?: string;
}

export interface StaffDashboardService {
  getSummary(timeRange?: 'week' | 'month' | 'quarter'): Promise<StaffDashboardSummary>;
  getActionItems(statusFilter?: PriceSheetStatus | 'all', search?: string): Promise<ActionItemPriceSheet[]>;
  getSeasonCoverage(): Promise<SeasonCoverageItem[]>;
  getRecentActivities(): Promise<RecentActivity[]>;
  getHotelOptions(): Promise<HotelOption[]>;
  getSeasonOptions(): Promise<SeasonOption[]>;
  createQuickPriceSheet(input: QuickCreateInput): Promise<ActionItemPriceSheet>;
}
