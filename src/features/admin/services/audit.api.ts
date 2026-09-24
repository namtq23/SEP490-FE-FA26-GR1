import type { AuditLogEntry, AuditQuery, AuditLogService } from './audit.types';
import type { Paginated, Id } from '@/types/common';
import { httpClient } from '@/services/httpClient';

export class AuditApiService implements AuditLogService {
  async listLogs(query: AuditQuery = {}): Promise<Paginated<AuditLogEntry>> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.module && query.module !== 'all') params.set('module', query.module);
    if (query.dateRange && query.dateRange !== 'all') params.set('dateRange', query.dateRange);

    const qs = params.toString();
    return httpClient<Paginated<AuditLogEntry>>(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
  }

  async getLogById(id: Id): Promise<AuditLogEntry | null> {
    return httpClient<AuditLogEntry>(`/admin/audit-logs/${id}`);
  }
}

export const auditApiService = new AuditApiService();
