import type {
  AuditLogEntry,
  AuditStats,
  AuditQuery,
  AuditLogService,
} from './audit.types';
import type { Paginated, Id } from '@/types/common';
import { MOCK_AUDIT_LOGS, MOCK_AUDIT_STATS } from '../mocks/audit.fixture';

const MOCK_DELAY_MS = 300;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class AuditMockService implements AuditLogService {
  private logs: AuditLogEntry[] = [...MOCK_AUDIT_LOGS];

  async getStats(): Promise<AuditStats> {
    await delay(MOCK_DELAY_MS);
    // Tính toán lại theo dữ liệu thực tế
    const todayStr = '2026-09-22';
    const todayLogs = this.logs.filter((l) => l.timestamp.startsWith(todayStr)).length;
    const highOrCriticalLogs = this.logs.filter((l) => l.severity === 'high' || l.severity === 'critical').length;
    const failedLogs = this.logs.filter((l) => l.status === 'FAILED' || l.status === 'WARNING').length;

    return {
      totalLogs: MOCK_AUDIT_STATS.totalLogs,
      todayLogs: Math.max(todayLogs, MOCK_AUDIT_STATS.todayLogs),
      highOrCriticalLogs: Math.max(highOrCriticalLogs, MOCK_AUDIT_STATS.highOrCriticalLogs),
      failedLogs: Math.max(failedLogs, MOCK_AUDIT_STATS.failedLogs),
    };
  }

  async listLogs(query: AuditQuery = {}): Promise<Paginated<AuditLogEntry>> {
    await delay(MOCK_DELAY_MS);

    let filtered = [...this.logs];

    // 1. Tìm kiếm theo từ khóa (Mã log, tên tác nhân, email, đối tượng, IP, tóm tắt)
    if (query.search?.trim()) {
      const keyword = query.search.trim().toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.id.toLowerCase().includes(keyword) ||
          log.actor.name.toLowerCase().includes(keyword) ||
          log.actor.email.toLowerCase().includes(keyword) ||
          log.target.toLowerCase().includes(keyword) ||
          log.targetId.toLowerCase().includes(keyword) ||
          log.summary.toLowerCase().includes(keyword) ||
          log.ipAddress.toLowerCase().includes(keyword)
      );
    }

    // 2. Lọc theo Phân hệ (Module)
    if (query.module && query.module !== 'all') {
      filtered = filtered.filter((log) => log.module === query.module);
    }

    // 3. Lọc theo Hành động (Action)
    if (query.action && query.action !== 'all') {
      filtered = filtered.filter((log) => log.action === query.action);
    }

    // 4. Lọc theo Mức độ quan trọng (Severity)
    if (query.severity && query.severity !== 'all') {
      filtered = filtered.filter((log) => log.severity === query.severity);
    }

    // 5. Lọc theo Trạng thái (Status)
    if (query.status && query.status !== 'all') {
      filtered = filtered.filter((log) => log.status === query.status);
    }

    // 6. Lọc theo Khoảng thời gian (Date Range)
    if (query.dateRange && query.dateRange !== 'all') {
      const now = new Date('2026-09-22T23:59:59.000Z');
      filtered = filtered.filter((log) => {
        const logDate = new Date(log.timestamp);
        const diffMs = now.getTime() - logDate.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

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

  async exportLogs(query: AuditQuery = {}): Promise<{ downloadUrl: string; totalExported: number; fileName: string }> {
    await delay(500);
    const result = await this.listLogs({ ...query, page: 1, pageSize: 1000 });
    const dateStamp = new Date().toISOString().slice(0, 10);
    return {
      downloadUrl: `#mock-export-audit-${dateStamp}.xlsx`,
      totalExported: result.total,
      fileName: `ERP_Travel_Audit_Logs_${dateStamp}.xlsx`,
    };
  }
}

export const auditMockService = new AuditMockService();
