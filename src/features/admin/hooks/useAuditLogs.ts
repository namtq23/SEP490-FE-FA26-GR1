import { useState, useEffect, useCallback } from 'react';
import type {
  AuditLogEntry,
  AuditStats,
  AuditQuery,
} from '../services/audit.types';
import { auditLogService } from '../services/audit.service';
import type { Id } from '@/types/common';

const DEFAULT_QUERY: AuditQuery = {
  page: 1,
  pageSize: 10,
  search: '',
  module: 'all',
  action: 'all',
  severity: 'all',
  status: 'all',
  dateRange: 'all',
};

export function useAuditLogs() {
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [items, setItems] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState<AuditQuery>(DEFAULT_QUERY);

  // Detail Modal state
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  // Export State
  const [exportLoading, setExportLoading] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Fetch Stats
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const res = await auditLogService.getStats();
      setStats(res);
    } catch (err) {
      console.error('Lỗi khi tải thống kê audit log:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Fetch Logs
  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await auditLogService.listLogs(query);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tải danh sách nhật ký kiểm toán';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [query]);

  // Initial load & query changes
  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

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

  const refreshLogs = useCallback(() => {
    void fetchLogs();
    void fetchStats();
  }, [fetchLogs, fetchStats]);

  const openDetailModal = useCallback(async (entryOrId: AuditLogEntry | Id) => {
    setIsDetailOpen(true);
    if (typeof entryOrId === 'object' && entryOrId !== null) {
      setSelectedLog(entryOrId);
      return;
    }

    try {
      setDetailLoading(true);
      const log = await auditLogService.getLogById(entryOrId);
      setSelectedLog(log);
    } catch (err) {
      console.error('Lỗi tải chi tiết audit log:', err);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetailModal = useCallback(() => {
    setIsDetailOpen(false);
    setSelectedLog(null);
  }, []);

  const handleExport = useCallback(async () => {
    try {
      setExportLoading(true);
      setExportNotice(null);
      const res = await auditLogService.exportLogs(query);
      setExportNotice(`Đã trích xuất thành công ${res.totalExported} bản ghi kiểm toán (${res.fileName}).`);
      setTimeout(() => setExportNotice(null), 6000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xuất dữ liệu thất bại';
      setExportNotice(`Lỗi: ${msg}`);
    } finally {
      setExportLoading(false);
    }
  }, [query]);

  return {
    stats,
    statsLoading,
    items,
    total,
    loading,
    error,
    query,
    updateQuery,
    resetFilters,
    refreshLogs,
    selectedLog,
    isDetailOpen,
    detailLoading,
    openDetailModal,
    closeDetailModal,
    exportLoading,
    exportNotice,
    handleExport,
  };
}
