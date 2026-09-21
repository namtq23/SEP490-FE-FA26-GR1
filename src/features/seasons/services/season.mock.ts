import type { Id } from '@/types/common';
import type {
  Season,
  SeasonStatus,
  SeasonSummaryStats,
  SeasonHotelCoverage,
  SeasonFilterQuery,
  PaginatedSeasons,
  CreateSeasonInput,
  UpdateSeasonInput,
  DuplicateSeasonInput,
} from './season.types';
import type { SeasonApiService } from './season.api';
import { mockSeasonsData, mockCoverageBreakdown } from '../mocks/season.fixture';

class SeasonMockService implements SeasonApiService {
  private seasons: Season[] = [...mockSeasonsData];

  private delay(ms = 200): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getSeasons(query: SeasonFilterQuery = {}): Promise<PaginatedSeasons> {
    await this.delay();
    let filtered = [...this.seasons];

    // Search keyword
    if (query.search?.trim()) {
      const s = query.search.trim().toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(s) ||
          item.code.toLowerCase().includes(s) ||
          item.description.toLowerCase().includes(s)
      );
    }

    // Filter by type
    if (query.type && query.type !== 'all') {
      filtered = filtered.filter((item) => item.type === query.type);
    }

    // Filter by year
    if (query.year && query.year !== 'all') {
      filtered = filtered.filter((item) => item.year === Number(query.year));
    }

    // Filter by status
    if (query.status && query.status !== 'all') {
      filtered = filtered.filter((item) => item.status === query.status);
    }

    // Sort by priority desc, then year desc, then fromDate asc
    filtered.sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      if (b.priority !== a.priority) return b.priority - a.priority;
      return new Date(a.fromDate).getTime() - new Date(b.fromDate).getTime();
    });

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const total = filtered.length;
    const startIndex = (page - 1) * pageSize;
    const items = filtered.slice(startIndex, startIndex + pageSize);

    return {
      items,
      total,
      page,
      pageSize,
    };
  }

  async getSeasonById(id: Id): Promise<Season> {
    await this.delay();
    const item = this.seasons.find((s) => s.id === id);
    if (!item) {
      throw new Error(`Không tìm thấy mùa du lịch với mã ${String(id)}`);
    }
    return { ...item };
  }

  async getSeasonStats(): Promise<SeasonSummaryStats> {
    await this.delay();
    const totalSeasons = this.seasons.length;
    const activeSeasons = this.seasons.filter((s) => s.status === 'active').length;
    const peakSeasons = this.seasons.filter((s) => s.type === 'peak').length;
    const upcomingSeasons = this.seasons.filter((s) => s.status === 'upcoming').length;

    const totalCovered = this.seasons.reduce((acc, s) => acc + s.hotelCoverageCount, 0);
    const totalPossible = this.seasons.reduce((acc, s) => acc + s.totalHotelsCount, 0);
    const avgCoveragePercent = totalPossible > 0 ? Math.round((totalCovered / totalPossible) * 100) : 0;

    return {
      totalSeasons,
      activeSeasons,
      peakSeasons,
      upcomingSeasons,
      avgCoveragePercent,
    };
  }

  async getSeasonHotelCoverage(seasonId: Id): Promise<SeasonHotelCoverage> {
    await this.delay();
    const existing = mockCoverageBreakdown[String(seasonId)];
    if (existing) {
      return existing;
    }

    const season = this.seasons.find((s) => s.id === seasonId);
    const code = season ? season.code : 'SEASON';
    const name = season ? season.name : 'Mùa du lịch';
    const completed = season ? season.hotelCoverageCount : 30;
    const total = season ? season.totalHotelsCount : 50;

    return {
      seasonId,
      seasonCode: code,
      seasonName: name,
      totalCompleted: completed,
      totalHotels: total,
      overallCoveragePercent: total > 0 ? Math.round((completed / total) * 100) : 0,
      areaBreakdown: [
        {
          areaId: 'dn',
          areaName: 'Đà Nẵng - Hội An',
          completedHotels: Math.round(completed * 0.4),
          totalHotels: 16,
          coveragePercent: Math.round((Math.round(completed * 0.4) / 16) * 100),
          hotels: [
            { id: 'h-01', name: 'Sunrise Beach Resort & Spa', star: 5, priceSheetStatus: 'approved' },
            { id: 'h-03', name: 'Novotel Danang Premier Han River', star: 5, priceSheetStatus: 'approved' },
          ],
        },
        {
          areaId: 'nt',
          areaName: 'Nha Trang - Cam Ranh',
          completedHotels: Math.round(completed * 0.3),
          totalHotels: 12,
          coveragePercent: Math.round((Math.round(completed * 0.3) / 12) * 100),
          hotels: [
            { id: 'h-05', name: 'Vinpearl Resort Nha Trang', star: 5, priceSheetStatus: 'approved' },
          ],
        },
        {
          areaId: 'pq',
          areaName: 'Phú Quốc',
          completedHotels: Math.round(completed * 0.2),
          totalHotels: 12,
          coveragePercent: Math.round((Math.round(completed * 0.2) / 12) * 100),
          hotels: [
            { id: 'h-07', name: 'JW Marriott Phu Quoc Emerald Bay', star: 5, priceSheetStatus: 'approved' },
          ],
        },
        {
          areaId: 'sp',
          areaName: 'Sa Pa - Tây Bắc',
          completedHotels: Math.max(0, completed - Math.round(completed * 0.9)),
          totalHotels: 10,
          coveragePercent: 50,
          hotels: [
            { id: 'h-02', name: 'Silk Path Grand Resort & Spa Sa Pa', star: 5, priceSheetStatus: 'approved' },
          ],
        },
      ],
    };
  }

  async createSeason(input: CreateSeasonInput): Promise<Season> {
    await this.delay();

    // Check unique code
    const duplicate = this.seasons.find(
      (s) => s.code.trim().toUpperCase() === input.code.trim().toUpperCase()
    );
    if (duplicate) {
      throw new Error(`Mã mùa "${input.code}" đã tồn tại. Vui lòng chọn mã khác.`);
    }

    const now = new Date().toISOString();
    const newSeason: Season = {
      id: `s-${Date.now()}`,
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      type: input.type,
      year: Number(input.year),
      fromDate: input.fromDate,
      toDate: input.toDate,
      priority: Number(input.priority) || 5,
      defaultSurchargePercent: Number(input.defaultSurchargePercent) || 0,
      status: input.isActive === false ? 'inactive' : 'upcoming',
      description: input.description?.trim() || '',
      hotelCoverageCount: 0,
      totalHotelsCount: 50,
      linkedRulesCount: 0,
      applicableMarkets: ['Đang cấu hình'],
      createdAt: now,
      updatedAt: now,
    };

    this.seasons.unshift(newSeason);
    return { ...newSeason };
  }

  async updateSeason(id: Id, input: UpdateSeasonInput): Promise<Season> {
    await this.delay();
    const index = this.seasons.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error('Không tìm thấy mùa du lịch cần cập nhật.');
    }

    if (input.code) {
      const duplicate = this.seasons.find(
        (s) => s.id !== id && s.code.trim().toUpperCase() === input.code?.trim().toUpperCase()
      );
      if (duplicate) {
        throw new Error(`Mã mùa "${input.code}" đã được sử dụng bởi mùa khác.`);
      }
    }

    const current = this.seasons[index];
    const updated: Season = {
      ...current,
      ...(input.code && { code: input.code.trim().toUpperCase() }),
      ...(input.name && { name: input.name.trim() }),
      ...(input.type && { type: input.type }),
      ...(input.year && { year: Number(input.year) }),
      ...(input.fromDate && { fromDate: input.fromDate }),
      ...(input.toDate && { toDate: input.toDate }),
      ...(input.priority !== undefined && { priority: Number(input.priority) }),
      ...(input.defaultSurchargePercent !== undefined && {
        defaultSurchargePercent: Number(input.defaultSurchargePercent),
      }),
      ...(input.description !== undefined && { description: input.description.trim() }),
      ...(input.status && { status: input.status }),
      ...(input.isActive !== undefined && { status: input.isActive ? 'active' : 'inactive' }),
      updatedAt: new Date().toISOString(),
    };

    this.seasons[index] = updated;
    return { ...updated };
  }

  async toggleSeasonStatus(id: Id): Promise<Season> {
    await this.delay();
    const index = this.seasons.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error('Không tìm thấy mùa du lịch.');
    }

    const current = this.seasons[index];
    const newStatus: SeasonStatus = current.status === 'active' ? 'inactive' : 'active';
    const updated: Season = {
      ...current,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    };

    this.seasons[index] = updated;
    return { ...updated };
  }

  async duplicateSeason(input: DuplicateSeasonInput): Promise<Season> {
    await this.delay();

    const source = this.seasons.find((s) => s.id === input.sourceSeasonId);
    if (!source) {
      throw new Error('Không tìm thấy mùa nguồn cần nhân bản.');
    }

    const duplicate = this.seasons.find(
      (s) => s.code.trim().toUpperCase() === input.targetCode.trim().toUpperCase()
    );
    if (duplicate) {
      throw new Error(`Mã mùa "${input.targetCode}" đã tồn tại. Vui lòng chọn mã khác.`);
    }

    const now = new Date().toISOString();
    const newSeason: Season = {
      id: `s-clone-${Date.now()}`,
      code: input.targetCode.trim().toUpperCase(),
      name: input.targetName.trim(),
      type: source.type,
      year: Number(input.targetYear),
      fromDate: input.fromDate,
      toDate: input.toDate,
      priority: Number(input.priority) || source.priority,
      defaultSurchargePercent: Number(input.defaultSurchargePercent) || source.defaultSurchargePercent,
      status: 'upcoming',
      description: `[Nhân bản từ ${source.name}] ${source.description}`,
      hotelCoverageCount: 0,
      totalHotelsCount: 50,
      linkedRulesCount: input.copyRules ? source.linkedRulesCount : 0,
      applicableMarkets: source.applicableMarkets ? [...source.applicableMarkets] : [],
      createdAt: now,
      updatedAt: now,
    };

    this.seasons.unshift(newSeason);
    return { ...newSeason };
  }

  async deleteSeason(id: Id): Promise<void> {
    await this.delay();
    const index = this.seasons.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error('Không tìm thấy mùa cần xóa.');
    }

    const season = this.seasons[index];
    if (season.hotelCoverageCount > 0) {
      throw new Error(
        `Không thể xóa mùa "${season.name}" vì đang có ${season.hotelCoverageCount} khách sạn đã nộp bảng giá. Vui lòng chuyển trạng thái sang "Tạm ngưng" để bảo toàn dữ liệu đối soát!`
      );
    }

    this.seasons.splice(index, 1);
  }
}

export const seasonMockService = new SeasonMockService();
