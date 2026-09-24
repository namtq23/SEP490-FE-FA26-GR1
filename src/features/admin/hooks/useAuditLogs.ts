import { useState, useEffect, useCallback } from 'react';
import type { AuditLogEntry, AuditQuery } from '../services/audit.types';
import { auditLogService } from '../services/audit.service';

const DEFAULT_QUERY: AuditQuery = {
  page: 1,
  pageSize: 10,
  search: '',
  module: 'all',
  dateRange: 'all',
};

export function useAuditLogs() {
  const [items, setItems] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState<AuditQuery>(DEFAULT_QUERY);

  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await auditLogService.listLogs(query);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tải nhật ký hoạt động';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const updateQuery = useCallback((newQuery: Partial<AuditQuery>) => {
    setQuery((prev) => ({
      ...prev,
      ...newQuery,
      // Nếu thay đổi bộ lọc (không phải đổi trang), reset về trang 1
      page: newQuery.page !== undefined ? newQuery.page : 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setQuery(DEFAULT_QUERY);
  }, []);

  return {
    items,
    total,
    loading,
    error,
    query,
    updateQuery,
    resetFilters,
    selectedLog,
    openDetail: setSelectedLog,
    closeDetail: () => setSelectedLog(null),
  };
}
