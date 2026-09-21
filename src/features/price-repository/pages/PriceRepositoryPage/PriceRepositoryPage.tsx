import { usePriceRepository } from '../../hooks/usePriceRepository';
import {
  RepositoryStats,
  RepositoryFilterBar,
  RepositoryTable,
  ReadonlyPriceMatrixModal,
  VersionHistoryModal,
  ExportRepositoryModal,
} from '../../components';
import { Button } from '@/components';
import styles from './PriceRepositoryPage.module.css';

export function PriceRepositoryPage() {
  const {
    stats,
    statsLoading,
    items,
    total,
    loading,
    query,
    updateQuery,
    resetFilters,
    matrixItem,
    openMatrixModal,
    closeMatrixModal,
    versionHotel,
    versionHistory,
    versionLoading,
    openVersionHistory,
    closeVersionHistory,
    isExportModalOpen,
    openExportModal,
    closeExportModal,
  } = usePriceRepository();

  const totalPages = Math.ceil(total / (query.pageSize ?? 10)) || 1;
  const currentPage = query.page ?? 1;

  return (
    <div className={styles.pageContainer}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerTitleBox}>
          <h1 className={styles.title}>
            <span>📚</span> Kho dữ liệu giá tập trung (Central Price Repository)
          </h1>
          <p className={styles.subtitle}>
            Tra cứu các biểu giá khách sạn đã phê duyệt, phân tích ma trận giá đa chiều & theo dõi thời hạn hợp đồng
          </p>
        </div>

        <div className={styles.readOnlyBadge}>
          <span>🔒</span>
          <span>Chế độ: <strong>Chỉ đọc (Read-Only)</strong></span>
        </div>
      </div>

      {/* KPI Stats */}
      <RepositoryStats stats={stats} loading={statsLoading} />

      {/* Filter Bar */}
      <RepositoryFilterBar
        query={query}
        onQueryChange={updateQuery}
        onReset={resetFilters}
        onExportClick={openExportModal}
        loading={loading}
      />

      {/* Main Table */}
      <RepositoryTable
        items={items}
        loading={loading}
        onViewMatrix={openMatrixModal}
        onViewHistory={openVersionHistory}
      />

      {/* Pagination */}
      {total > 0 && (
        <div className={styles.paginationRow}>
          <span>
            Hiển thị <strong>{items.length}</strong> trên tổng số <strong>{total}</strong> bảng giá đã duyệt
          </span>
          <div className={styles.paginationButtons}>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage <= 1 || loading}
              onClick={() => updateQuery({ page: currentPage - 1 })}
            >
              Trang trước
            </Button>
            <span>
              Trang {currentPage} / {totalPages}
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

      {/* Read-Only Matrix Modal */}
      <ReadonlyPriceMatrixModal
        item={matrixItem}
        onClose={closeMatrixModal}
      />

      {/* Version History Modal */}
      <VersionHistoryModal
        hotelName={versionHotel?.hotelName ?? null}
        history={versionHistory}
        loading={versionLoading}
        onClose={closeVersionHistory}
      />

      {/* Export Modal */}
      <ExportRepositoryModal
        isOpen={isExportModalOpen}
        query={query}
        totalFiltered={total}
        onClose={closeExportModal}
      />
    </div>
  );
}
