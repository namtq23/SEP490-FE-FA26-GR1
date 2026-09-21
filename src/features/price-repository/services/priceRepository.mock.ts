import type {
  PriceRepositoryService,
  PriceRepositoryItem,
  PriceRepositoryStats,
  PriceVersionHistoryItem,
  PriceRepositoryQuery,
} from './priceRepository.types';
import type { Paginated, Id } from '@/types/common';
import {
  mockRepositoryStats,
  mockRepositoryItems,
  mockVersionHistoryMap,
} from '../mocks/priceRepository.fixture';

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

export const priceRepositoryMockService: PriceRepositoryService = {
  async getStats(): Promise<PriceRepositoryStats> {
    await delay();
    return mockRepositoryStats;
  },

  async listRepository(query: PriceRepositoryQuery = {}): Promise<Paginated<PriceRepositoryItem>> {
    await delay();
    let list = [...mockRepositoryItems];

    if (query.search?.trim()) {
      const q = query.search.toLowerCase();
      list = list.filter(
        (item) =>
          item.hotelName.toLowerCase().includes(q) ||
          item.sheetCode.toLowerCase().includes(q) ||
          item.contractNumber.toLowerCase().includes(q) ||
          item.area.toLowerCase().includes(q)
      );
    }

    if (query.area && query.area !== 'all') {
      list = list.filter((item) => item.area === query.area);
    }

    if (query.star && query.star !== 'all') {
      list = list.filter((item) => item.star === query.star);
    }

    if (query.year && query.year !== 'all') {
      list = list.filter((item) => item.year === query.year);
    }

    if (query.contractStatus && query.contractStatus !== 'all') {
      list = list.filter((item) => item.contractStatus === query.contractStatus);
    }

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

  async getItemById(id: Id): Promise<PriceRepositoryItem> {
    await delay();
    const item = mockRepositoryItems.find((i) => i.id === id);
    if (!item) {
      throw new Error(`Không tìm thấy bảng giá ID: ${id}`);
    }
    return item;
  },

  async getVersionHistory(hotelId: Id): Promise<PriceVersionHistoryItem[]> {
    await delay();
    return (
      mockVersionHistoryMap[hotelId] || [
        {
          versionId: `v-${hotelId}-current`,
          versionLabel: 'v2026.1 (Hiện hành)',
          seasonName: 'Hè 2026',
          seasonYear: 2026,
          validPeriod: '01/05/2026 — 31/08/2026',
          approvedAt: '2026-04-05',
          approvedBy: 'Trần Thị Bích (Manager)',
          avgRoomPrice: 2400000,
          note: 'Bản hợp đồng biểu giá chuẩn đã duyệt.',
        },
      ]
    );
  },

  async exportRepository(query: PriceRepositoryQuery = {}): Promise<{ downloadUrl: string; fileName: string }> {
    await delay(650);
    const dateStr = new Date().toISOString().slice(0, 10);
    const yearStr = query.year && query.year !== 'all' ? `_${query.year}` : '';
    const areaStr = query.area && query.area !== 'all' ? `_${query.area}` : '';
    const fileName = `Kho_Gia_Tong_Hop${yearStr}${areaStr}_${dateStr}.xlsx`;
    return {
      downloadUrl: `#download-mock-${fileName}`,
      fileName,
    };
  },
};
