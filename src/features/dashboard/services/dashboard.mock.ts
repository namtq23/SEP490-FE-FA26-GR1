import { MOCK_DELAY_MS } from '@/services/config';
import type {
  StaffDashboardService,
  StaffDashboardSummary,
  ActionItemPriceSheet,
  SeasonCoverageItem,
  RecentActivity,
  HotelOption,
  SeasonOption,
  QuickCreateInput,
  PriceSheetStatus,
} from './dashboard.types';
import {
  mockSummary,
  mockActionItems,
  mockSeasonCoverage,
  mockRecentActivities,
  mockHotelOptions,
  mockSeasonOptions,
} from '../mocks/dashboard.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));

let actionItemsDb: ActionItemPriceSheet[] = [...mockActionItems];
let summaryDb: StaffDashboardSummary = { ...mockSummary };
let activitiesDb: RecentActivity[] = [...mockRecentActivities];

export const dashboardService: StaffDashboardService = {
  async getSummary(timeRange = 'month') {
    await delay();
    if (timeRange === 'week') {
      return {
        ...summaryDb,
        returnedCount: 2,
        draftCount: 2,
        pendingCount: 3,
        approvedCount: 5,
      };
    }
    if (timeRange === 'quarter') {
      return {
        ...summaryDb,
        returnedCount: 3,
        draftCount: 5,
        pendingCount: 8,
        approvedCount: 34,
      };
    }
    return { ...summaryDb };
  },

  async getActionItems(statusFilter: PriceSheetStatus | 'all' = 'all', search = '') {
    await delay();
    let result = [...actionItemsDb];
    if (statusFilter !== 'all') {
      result = result.filter((item) => item.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.hotelName.toLowerCase().includes(q) ||
          item.area.toLowerCase().includes(q) ||
          item.seasonName.toLowerCase().includes(q) ||
          (item.returnedReason && item.returnedReason.toLowerCase().includes(q))
      );
    }
    return result;
  },

  async getSeasonCoverage(): Promise<SeasonCoverageItem[]> {
    await delay();
    return [...mockSeasonCoverage];
  },

  async getRecentActivities(): Promise<RecentActivity[]> {
    await delay();
    return [...activitiesDb];
  },

  async getHotelOptions(): Promise<HotelOption[]> {
    await delay(100);
    return [...mockHotelOptions];
  },

  async getSeasonOptions(): Promise<SeasonOption[]> {
    await delay(100);
    return [...mockSeasonOptions];
  },

  async createQuickPriceSheet(input: QuickCreateInput): Promise<ActionItemPriceSheet> {
    await delay(450);
    const hotel = mockHotelOptions.find((h) => h.id === input.hotelId) ?? {
      id: input.hotelId,
      name: 'Khách sạn mới',
      star: 4 as const,
      area: 'Đà Nẵng',
    };
    const season = mockSeasonOptions.find((s) => s.id === input.seasonId) ?? {
      id: input.seasonId,
      name: 'Mùa Hè Cao Điểm 2026',
      year: 2026,
      type: 'peak' as const,
    };

    const newSheet: ActionItemPriceSheet = {
      id: `ps-${Date.now()}`,
      hotelId: hotel.id,
      hotelName: hotel.name,
      hotelStar: hotel.star,
      area: hotel.area,
      seasonId: season.id,
      seasonName: season.name,
      status: 'draft',
      updatedAt: 'Vừa xong',
      totalRooms: 3,
    };

    actionItemsDb = [newSheet, ...actionItemsDb];
    summaryDb = {
      ...summaryDb,
      draftCount: summaryDb.draftCount + 1,
    };

    activitiesDb = [
      {
        id: `act-${Date.now()}`,
        timestamp: 'Vừa xong',
        type: 'created',
        title: 'Khởi tạo bảng giá nháp mới',
        description: `Bạn đã tạo bảng giá nháp cho ${hotel.name} (${season.name}).`,
        actorName: 'Nguyễn Văn A',
        targetId: newSheet.id,
      },
      ...activitiesDb,
    ];

    return newSheet;
  },
};
