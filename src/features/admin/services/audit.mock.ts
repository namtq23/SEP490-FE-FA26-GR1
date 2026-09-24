import type { AuditLogEntry, AuditQuery, AuditLogService } from './audit.types';
import type { Paginated, Id } from '@/types/common';
import { MOCK_AUDIT_LOGS } from '../mocks/audit.fixture';

const MOCK_DELAY_MS = 300;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class AuditMockService implements AuditLogService {
  private logs: AuditLogEntry[] = [...MOCK_AUDIT_LOGS];

  async listLogs(query: AuditQuery = {}): Promise<Paginated<AuditLogEntry>> {
    await delay(MOCK_DELAY_MS);

    let filtered = [...this.logs];

    // 1. Tìm kiếm theo người thực hiện, đối tượng, mô tả
    if (query.search?.trim()) {
      const keyword = query.search.trim().toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.actor.name.toLowerCase().includes(keyword) ||
          log.target.toLowerCase().includes(keyword) ||
          log.summary.toLowerCase().includes(keyword),
      );
    }

    // 2. Lọc theo Phân hệ (Module)
    if (query.module && query.module !== 'all') {
      filtered = filtered.filter((log) => log.module === query.module);
    }

    // 3. Lọc theo Khoảng thời gian (Date Range)
    if (query.dateRange && query.dateRange !== 'all') {
      const now = new Date('2026-09-22T23:59:59.000Z');
      filtered = filtered.filter((log) => {
        const diffDays =
          (now.getTime() - new Date(log.timestamp).getTime()) / (1000 * 60 * 60 * 24);

        if (query.dateRange === 'today') {
          return log.timestamp.startsWith('2026-09-22');
        }
        if (query.dateRange === '7days') {
          return diffDays <= 7;
        }
        if (query.dateRange === '30days') {
          return diffDays <= 30;
        }
        return true;
      });
    }

    // Sắp xếp mới nhất trước
    filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const total = filtered.length;
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const startIndex = (page - 1) * pageSize;
    const items = filtered.slice(startIndex, startIndex + pageSize);

    return {
      items,
      total,
      page,
      pageSize,
    };
  }

  async getLogById(id: Id): Promise<AuditLogEntry | null> {
    await delay(150);
    const found = this.logs.find((log) => log.id === id);
    return found ? { ...found } : null;
  }
}

export const auditMockService = new AuditMockService();
