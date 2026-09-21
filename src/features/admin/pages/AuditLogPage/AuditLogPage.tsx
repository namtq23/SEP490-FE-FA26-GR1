import { useAuditLogs } from '../../hooks/useAuditLogs';
import {
  AuditStatsCards,
  AuditFilterBar,
  AuditLogTable,
  AuditDetailModal,
} from '../../components';
import { Button } from '@/components';
import styles from './AuditLogPage.module.css';

export function AuditLogPage() {
  const {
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
  } = useAuditLogs();

  const totalPages = Math.ceil(total / (query.pageSize ?? 10)) || 1;
  const currentPage = query.page ?? 1;

  return (
    <div className={styles.page}>
      {/* Header Banner */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>
            <span>📜</span> Nhật ký Kiểm toán & Truy vết Hệ thống
          </h1>
          <p className={styles.subtitle}>
            Giám sát toàn diện lịch sử thao tác, biến động ma trận giá 5 chiều, phê duyệt bảng giá,
            quy tắc định giá và các sự kiện bảo mật
          </p>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.roleBadge}>
            <span>🛡️</span>
            <span>Phân quyền: <strong>Admin / Trưởng bộ phận / Quản lý</strong></span>
          </div>
        </div>
      </div>

      {/* Export Notice Banner */}
      {exportNotice && (
        <div className={styles.exportAlert} role="status">
          <span className={styles.exportAlertIcon}>📥</span>
          <span>{exportNotice}</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className={styles.errorAlert} role="alert">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* KPI Stats Summary */}
      <AuditStatsCards stats={stats} loading={statsLoading} />

      {/* Filter Bar */}
      <AuditFilterBar
        query={query}
        onQueryChange={updateQuery}
        onReset={resetFilters}
        onRefresh={refreshLogs}
        onExport={handleExport}
        exportLoading={exportLoading}
      />

      {/* Main Audit Log Table */}
      <AuditLogTable
        items={items}
        loading={loading}
        onViewDetail={openDetailModal}
      />

      {/* Pagination Row */}
      {total > 0 && (
        <div className={styles.paginationRow}>
          <div className={styles.paginationInfo}>
            Hiển thị <strong>{items.length}</strong> trên tổng số <strong>{total}</strong> sự kiện kiểm toán
          </div>

          <div className={styles.paginationControls}>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage <= 1 || loading}
              onClick={() => updateQuery({ page: currentPage - 1 })}
            >
              Trang trước
            </Button>

            <span className={styles.pageIndicator}>
              Trang <strong>{currentPage}</strong> / {totalPages}
            </span>

            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage >= totalPages || loading}
              onClick={() => updateQuery({ page: currentPage + 1 })}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}

      {/* Detail Modal with Visual Diff */}
      <AuditDetailModal
        isOpen={isDetailOpen}
        log={selectedLog}
        loading={detailLoading}
        onClose={closeDetailModal}
      />
    </div>
  );
}
