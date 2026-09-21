import type {
  AuditLogEntry,
  AuditStats,
  AuditQuery,
  AuditLogService,
} from './audit.types';
import type { Paginated, Id } from '@/types/common';
import { httpClient } from '@/services/httpClient';

export class AuditApiService implements AuditLogService {
  async getStats(): Promise<AuditStats> {
    return httpClient<AuditStats>('/admin/audit-logs/stats');
  }

  async listLogs(query: AuditQuery = {}): Promise<Paginated<AuditLogEntry>> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.module && query.module !== 'all') params.set('module', query.module);
    if (query.action && query.action !== 'all') params.set('action', query.action);
    if (query.severity && query.severity !== 'all') params.set('severity', query.severity);
    if (query.status && query.status !== 'all') params.set('status', query.status);
    if (query.dateRange && query.dateRange !== 'all') params.set('dateRange', query.dateRange);

    const qs = params.toString();
    return httpClient<Paginated<AuditLogEntry>>(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
  }

  async getLogById(id: Id): Promise<AuditLogEntry | null> {
    return httpClient<AuditLogEntry>(`/admin/audit-logs/${id}`);
  }

  async exportLogs(query: AuditQuery = {}): Promise<{ downloadUrl: string; totalExported: number; fileName: string }> {
    const params = new URLSearchParams();
    if (query.search) params.set('search', query.search);
    if (query.module && query.module !== 'all') params.set('module', query.module);
    if (query.action && query.action !== 'all') params.set('action', query.action);
    if (query.severity && query.severity !== 'all') params.set('severity', query.severity);
    if (query.status && query.status !== 'all') params.set('status', query.status);
    if (query.dateRange && query.dateRange !== 'all') params.set('dateRange', query.dateRange);

    const qs = params.toString();
    return httpClient<{ downloadUrl: string; totalExported: number; fileName: string }>(
      `/admin/audit-logs/export${qs ? `?${qs}` : ''}`
    );
  }
}

export const auditApiService = new AuditApiService();
