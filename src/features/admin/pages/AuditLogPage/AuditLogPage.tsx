import { useAuditLogs } from '../../hooks/useAuditLogs';
import { AuditFilterBar, AuditLogTable, AuditDetailModal } from '../../components';
import { Button } from '@/components';
import styles from './AuditLogPage.module.css';

export function AuditLogPage() {
  const {
    items,
    total,
    loading,
    error,
    query,
    updateQuery,
    resetFilters,
    selectedLog,
    openDetail,
    closeDetail,
  } = useAuditLogs();

  const totalPages = Math.ceil(total / (query.pageSize ?? 10)) || 1;
  const currentPage = query.page ?? 1;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Nhật ký hoạt động</h1>
        <p className={styles.subtitle}>Lịch sử thao tác của người dùng trên hệ thống</p>
      </div>

      {error && (
        <div className={styles.errorAlert} role="alert">
          ⚠️ {error}
        </div>
      )}

      <AuditFilterBar query={query} onQueryChange={updateQuery} onReset={resetFilters} />

      <AuditLogTable items={items} loading={loading} onViewDetail={openDetail} />

      {total > 0 && (
        <div className={styles.paginationRow}>
          <div className={styles.paginationInfo}>
            Hiển thị <strong>{items.length}</strong> / <strong>{total}</strong> hoạt động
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

      <AuditDetailModal log={selectedLog} onClose={closeDetail} />
    </div>
  );
}
