import { useSeasons } from '../../hooks/useSeasons';
import {
  SeasonStats,
  SeasonFilterBar,
  SeasonTable,
  SeasonFormModal,
  SeasonDetailModal,
  DuplicateSeasonModal,
  DeleteSeasonModal,
} from '../../components';
import { Button } from '@/components';
import styles from './SeasonManagementPage.module.css';

export function SeasonManagementPage() {
  const {
    items,
    total,
    loading,
    error,
    stats,
    statsLoading,
    query,
    actionLoading,
    updateQuery,
    resetFilters,
    refresh,
    formModal,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleSaveSeason,
    detailModal,
    openDetailModal,
    closeDetailModal,
    duplicateModal,
    openDuplicateModal,
    closeDuplicateModal,
    handleDuplicateSeason,
    deleteModal,
    openDeleteModal,
    closeDeleteModal,
    handleDeleteSeason,
    handleToggleStatus,
  } = useSeasons();

  const totalPages = Math.ceil(total / (query.pageSize ?? 10)) || 1;
  const currentPage = query.page ?? 1;

  return (
    <div className={styles.pageContainer}>
      {/* 1. Header Banner */}
      <div className={styles.pageHeader}>
        <div className={styles.headerTitleBox}>
          <h1 className={styles.title}>
            <span>🗓️</span> Quản lý Danh mục Mùa Du lịch &amp; Tính giá
          </h1>
          <p className={styles.subtitle}>
            Thiết lập chu kỳ mùa giá (Cao điểm / Thấp điểm / Lễ Tết), kiểm soát độ phủ bảng giá phòng khách sạn và quy hoạch biên độ phụ thu tour toàn hệ thống
          </p>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.adminBadge}>
            <span>⚙️</span>
            <span>Phân quyền: <strong>Quản trị viên (Admin) / Quản lý</strong></span>
          </div>
          <Button variant="ghost" size="sm" onClick={refresh} disabled={loading}>
            🔄 Làm mới
          </Button>
        </div>
      </div>

      {/* Error Alert if any */}
      {error && (
        <div className={styles.errorBanner}>
          <span>⚠️ {error}</span>
          <Button variant="ghost" size="sm" onClick={refresh}>
            Thử lại
          </Button>
        </div>
      )}

      {/* 2. KPI Stats */}
      <SeasonStats stats={stats} loading={statsLoading} />

      {/* 3. Filter Bar */}
      <SeasonFilterBar
        query={query}
        onQueryChange={updateQuery}
        onReset={resetFilters}
        onCreateClick={openCreateModal}
        loading={loading}
      />

      {/* 4. Table */}
      <SeasonTable
        items={items}
        loading={loading}
        onEdit={openEditModal}
        onViewDetail={openDetailModal}
        onDuplicate={openDuplicateModal}
        onToggleStatus={handleToggleStatus}
        onDelete={openDeleteModal}
      />

      {/* 5. Pagination */}
      {total > 0 && (
        <div className={styles.paginationRow}>
          <span>
            Hiển thị <strong>{items.length}</strong> trên tổng số <strong>{total}</strong> mùa giá trong hệ thống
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

      {/* 6. Form Modal (Create / Edit) */}
      <SeasonFormModal
        isOpen={formModal.isOpen}
        mode={formModal.mode}
        season={formModal.season}
        loading={actionLoading}
        onClose={closeFormModal}
        onSave={handleSaveSeason}
      />

      {/* 7. Detail Modal */}
      <SeasonDetailModal
        isOpen={detailModal.isOpen}
        season={detailModal.season}
        coverage={detailModal.coverage}
        loading={detailModal.loading}
        onClose={closeDetailModal}
      />

      {/* 8. Duplicate Modal */}
      <DuplicateSeasonModal
        isOpen={duplicateModal.isOpen}
        season={duplicateModal.season}
        loading={actionLoading}
        onClose={closeDuplicateModal}
        onConfirm={handleDuplicateSeason}
      />

      {/* 9. Delete Confirmation Modal */}
      <DeleteSeasonModal
        isOpen={deleteModal.isOpen}
        season={deleteModal.season}
        loading={actionLoading}
        onClose={closeDeleteModal}
        onConfirmDelete={handleDeleteSeason}
        onDeactivate={handleToggleStatus}
      />
    </div>
  );
}
