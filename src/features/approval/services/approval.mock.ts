import type { Id, Paginated } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import type {
  ApprovalService,
  ApprovalQueueQuery,
  PriceApprovalSummary,
  PriceApprovalDetail,
  ApprovePriceInput,
  ReturnPriceInput,
  ApprovalHistoryItem,
} from './approval.types';
import { approvalFixtures } from '../mocks/approval.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((r) => setTimeout(r, ms));

// Bản sao in-memory để thao tác an toàn trong phiên
const db: PriceApprovalDetail[] = [...approvalFixtures];

export const approvalMockService: ApprovalService = {
  async getQueue(query: ApprovalQueueQuery = {}): Promise<Paginated<PriceApprovalSummary>> {
    await delay();
    const { page = 1, pageSize = 10, search = '', status = 'all' } = query;

    let filtered = [...db];

    if (status && status !== 'all') {
      filtered = filtered.filter((item) => item.status === status);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.hotelName.toLowerCase().includes(q) ||
          item.sheetCode.toLowerCase().includes(q) ||
          item.submittedBy.name.toLowerCase().includes(q) ||
          item.area.toLowerCase().includes(q) ||
          item.seasonName.toLowerCase().includes(q)
      );
    }

    // Sắp xếp: Pending lên đầu, mới nhất lên trước
    filtered.sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });

    const start = (page - 1) * pageSize;
    const items: PriceApprovalSummary[] = filtered.slice(start, start + pageSize).map((detail) => {
      // Trả về dạng summary
      const {
        id,
        sheetCode,
        hotelId,
        hotelName,
        star,
        fiveStarClass,
        area,
        seasonId,
        seasonName,
        seasonType,
        seasonYear,
        submittedBy,
        submittedAt,
        status: itemStatus,
        reviewedBy,
        reviewedAt,
        totalRooms,
        offerCount,
        sourcePdfUrl,
        sourcePdfName,
        note,
      } = detail;
      return {
        id,
        sheetCode,
        hotelId,
        hotelName,
        star,
        fiveStarClass,
        area,
        seasonId,
        seasonName,
        seasonType,
        seasonYear,
        submittedBy,
        submittedAt,
        status: itemStatus,
        reviewedBy,
        reviewedAt,
        totalRooms,
        offerCount,
        sourcePdfUrl,
        sourcePdfName,
        note,
      };
    });

    return {
      items,
      total: filtered.length,
      page,
      pageSize,
    };
  },

  async getDetail(id: Id): Promise<PriceApprovalDetail> {
    await delay();
    const found = db.find((item) => item.id === id);
    if (!found) {
      throw new Error(`Không tìm thấy bảng giá với mã ID "${id}"`);
    }
    return JSON.parse(JSON.stringify(found));
  },

  async approve(input: ApprovePriceInput): Promise<PriceApprovalDetail> {
    await delay();
    const index = db.findIndex((item) => item.id === input.sheetId);
    if (index === -1) {
      throw new Error(`Không tìm thấy bảng giá "${input.sheetId}" để phê duyệt`);
    }

    const now = new Date().toISOString();
    const historyEntry: ApprovalHistoryItem = {
      id: `h-${Date.now()}`,
      action: 'approved',
      actorName: 'Trần Thị Bích (Manager)',
      actorRole: 'Manager Lưu trú',
      timestamp: now,
      comment: input.note || 'Bảng giá đã được phê duyệt hợp lệ và sẵn sàng đưa vào báo giá.',
      effectiveRange: `${input.effectiveFrom} — ${input.effectiveTo}`,
    };

    db[index] = {
      ...db[index],
      status: 'approved',
      reviewedBy: {
        id: 'u-mgr-current',
        name: 'Trần Thị Bích (Manager)',
      },
      reviewedAt: now,
      history: [...db[index].history, historyEntry],
    };

    return JSON.parse(JSON.stringify(db[index]));
  },

  async returnSheet(input: ReturnPriceInput): Promise<PriceApprovalDetail> {
    await delay();
    const index = db.findIndex((item) => item.id === input.sheetId);
    if (index === -1) {
      throw new Error(`Không tìm thấy bảng giá "${input.sheetId}" để trả về`);
    }

    const now = new Date().toISOString();
    const categoryLabels: Record<string, string> = {
      price_mismatch: 'Sai lệch giá hợp đồng gốc',
      missing_surcharge: 'Thiếu hoặc sai phụ thu ngày lễ/cuối tuần',
      wrong_segment: 'Nhầm lẫn phân khúc thị trường',
      other: 'Lý do khác',
    };

    const historyEntry: ApprovalHistoryItem = {
      id: `h-${Date.now()}`,
      action: 'returned',
      actorName: 'Trần Thị Bích (Manager)',
      actorRole: 'Manager Lưu trú',
      timestamp: now,
      comment: `[${categoryLabels[input.category] || 'Yêu cầu sửa'}] ${input.reason}`,
    };

    db[index] = {
      ...db[index],
      status: 'returned',
      reviewedBy: {
        id: 'u-mgr-current',
        name: 'Trần Thị Bích (Manager)',
      },
      reviewedAt: now,
      history: [...db[index].history, historyEntry],
    };

    return JSON.parse(JSON.stringify(db[index]));
  },
};
