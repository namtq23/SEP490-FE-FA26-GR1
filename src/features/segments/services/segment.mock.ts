import type {
  NationalitySegment,
  SegmentStats,
  SegmentQuery,
  CreateSegmentInput,
  UpdateSegmentInput,
  LinkedServiceItem,
  Country,
  NationalitySegmentService,
} from './segment.types';
import type { Paginated, Id } from '@/types/common';
import {
  mockSegments,
  mockCountries,
  mockLinkedServices,
} from '../mocks/segment.fixture';

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

let segmentsState: NationalitySegment[] = [...mockSegments];

export const nationalitySegmentMockService: NationalitySegmentService = {
  async getStats(): Promise<SegmentStats> {
    await delay(200);
    const activeSegments = segmentsState.filter((s) => s.isActive).length;
    const allAssignedCountries = new Set<string>();
    segmentsState.forEach((s) => s.countries.forEach((c) => allAssignedCountries.add(c.code)));

    return {
      totalSegments: segmentsState.length,
      activeSegments,
      totalAssignedCountries: allAssignedCountries.size,
      unassignedPopularCountriesCount: Math.max(0, mockCountries.length - allAssignedCountries.size),
    };
  },

  async listSegments(query: SegmentQuery = {}): Promise<Paginated<NationalitySegment>> {
    await delay(300);
    let list = [...segmentsState];

    if (query.search?.trim()) {
      const q = query.search.toLowerCase();
      list = list.filter(
        (seg) =>
          seg.name.toLowerCase().includes(q) ||
          seg.code.toLowerCase().includes(q) ||
          seg.internationalName.toLowerCase().includes(q) ||
          seg.countries.some((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q))
      );
    }

    if (query.region && query.region !== 'all') {
      list = list.filter((seg) => seg.region === query.region);
    }

    if (query.isActive !== undefined && query.isActive !== 'all') {
      list = list.filter((seg) => seg.isActive === query.isActive);
    }

    // Sắp xếp theo priority
    list.sort((a, b) => a.priority - b.priority);

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const paginatedItems = list.slice(start, start + pageSize);

    return {
      items: paginatedItems,
      total: list.length,
      page,
      pageSize,
    };
  },

  async getSegmentById(id: Id): Promise<NationalitySegment> {
    await delay(200);
    const seg = segmentsState.find((s) => s.id === id);
    if (!seg) throw new Error(`Không tìm thấy phân khúc quốc tịch ID: ${id}`);
    return seg;
  },

  async createSegment(input: CreateSegmentInput): Promise<NationalitySegment> {
    await delay(400);

    const exists = segmentsState.some(
      (s) => s.code.toUpperCase() === input.code.trim().toUpperCase()
    );
    if (exists) {
      throw new Error(`Mã phân khúc "${input.code}" đã tồn tại trên hệ thống.`);
    }

    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const newSegment: NationalitySegment = {
      id: `seg-${Date.now()}`,
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      internationalName: input.internationalName.trim(),
      region: input.region,
      countries: input.countries ?? [],
      description: input.description.trim(),
      badgeColor: input.badgeColor || '#3182ce',
      suggestedMarkupMin: input.suggestedMarkupMin,
      suggestedMarkupMax: input.suggestedMarkupMax,
      bookingWindowDaysAvg: input.bookingWindowDaysAvg,
      activePriceSheetsCount: 0,
      priority: input.priority ?? segmentsState.length + 1,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    segmentsState.push(newSegment);
    return newSegment;
  },

  async updateSegment(input: UpdateSegmentInput): Promise<NationalitySegment> {
    await delay(350);
    const index = segmentsState.findIndex((s) => s.id === input.id);
    if (index === -1) throw new Error(`Không tìm thấy phân khúc ID: ${input.id}`);

    const existing = segmentsState[index];
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const updated: NationalitySegment = {
      ...existing,
      ...input,
      code: input.code ? input.code.trim().toUpperCase() : existing.code,
      updatedAt: now,
    };

    segmentsState[index] = updated;
    return updated;
  },

  async toggleSegmentStatus(id: Id): Promise<{ id: Id; isActive: boolean }> {
    await delay(300);
    const seg = segmentsState.find((s) => s.id === id);
    if (!seg) throw new Error(`Không tìm thấy phân khúc ID: ${id}`);

    seg.isActive = !seg.isActive;
    seg.updatedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    return { id: seg.id, isActive: seg.isActive };
  },

  async deleteSegment(id: Id): Promise<{ success: boolean; message?: string }> {
    await delay(350);
    const seg = segmentsState.find((s) => s.id === id);
    if (!seg) throw new Error(`Không tìm thấy phân khúc ID: ${id}`);

    if (seg.activePriceSheetsCount > 0) {
      throw new Error(
        `Không thể xóa phân khúc "${seg.name}" vì đang có ${seg.activePriceSheetsCount} bảng giá dịch vụ liên kết. Vui lòng chuyển các bảng giá sang phân khúc khác hoặc tạm ngưng phân khúc.`
      );
    }

    segmentsState = segmentsState.filter((s) => s.id !== id);
    return { success: true, message: `Đã xóa phân khúc ${seg.name}` };
  },

  async assignCountries(segmentId: Id, countries: Country[]): Promise<NationalitySegment> {
    await delay(350);
    const seg = segmentsState.find((s) => s.id === segmentId);
    if (!seg) throw new Error(`Không tìm thấy phân khúc ID: ${segmentId}`);

    seg.countries = countries;
    seg.updatedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    return seg;
  },

  async getLinkedServices(segmentId: Id): Promise<LinkedServiceItem[]> {
    await delay(250);
    return (
      mockLinkedServices[segmentId] || [
        {
          id: `ls-${segmentId}-default`,
          serviceType: 'hotel',
          name: 'Bảng giá phòng lưu trữ tiêu chuẩn',
          location: 'Toàn quốc',
          contractNumber: 'HD-2026/SERIES-FIT',
          appliedSeason: 'Hè 2026',
          validPeriod: '01/05/2026 — 31/08/2026',
        },
      ]
    );
  },

  async getAllAvailableCountries(): Promise<Country[]> {
    await delay(150);
    return mockCountries;
  },
};
