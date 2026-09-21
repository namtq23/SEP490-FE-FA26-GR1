import { useNationalitySegments } from '../../hooks/useNationalitySegments';
import {
  SegmentStatsCards,
  SegmentFilterBar,
  SegmentTable,
  SegmentFormModal,
  ManageCountriesModal,
  SegmentUsageModal,
} from '../../components';
import { Button } from '@/components';
import styles from './SegmentManagementPage.module.css';

export function SegmentManagementPage() {
  const {
    stats,
    statsLoading,
    items,
    total,
    loading,
    query,
    allCountries,
    updateQuery,
    resetFilters,
    formModal,
    openCreateModal,
    openEditModal,
    closeFormModal,
    countriesModal,
    openCountriesModal,
    closeCountriesModal,
    usageModal,
    openUsageModal,
    closeUsageModal,
    handleSaveSegment,
    handleToggleStatus,
    handleDeleteSegment,
    handleAssignCountries,
  } = useNationalitySegments();

  const totalPages = Math.ceil(total / (query.pageSize ?? 10)) || 1;
  const currentPage = query.page ?? 1;

  return (
    <div className={styles.pageContainer}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerTitleBox}>
          <h1 className={styles.title}>
            <span>🌍</span> Quản lý Phân khúc Thị trường theo Quốc tịch
          </h1>
          <p className={styles.subtitle}>
            Thiết lập danh mục phân khúc khách hàng mục tiêu, quy hoạch quốc gia trực thuộc & cấu hình biên độ markup định giá tour
          </p>
        </div>

        <div className={styles.adminBadge}>
          <span>⚙️</span>
          <span>Phân quyền: <strong>Quản trị viên (Admin) / Quản lý</strong></span>
        </div>
      </div>

      {/* KPI Stats */}
      <SegmentStatsCards stats={stats} loading={statsLoading} />

      {/* Filter Bar */}
      <SegmentFilterBar
        query={query}
        onQueryChange={updateQuery}
        onReset={resetFilters}
        onCreateClick={openCreateModal}
        loading={loading}
      />

      {/* Main Table */}
      <SegmentTable
        items={items}
        loading={loading}
        onEdit={openEditModal}
        onManageCountries={openCountriesModal}
        onViewUsage={openUsageModal}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDeleteSegment}
      />

      {/* Pagination */}
      {total > 0 && (
        <div className={styles.paginationRow}>
          <span>
            Hiển thị <strong>{items.length}</strong> trên tổng số <strong>{total}</strong> phân khúc thị trường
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

      {/* Create / Edit Modal */}
      <SegmentFormModal
        isOpen={formModal.isOpen}
        mode={formModal.mode}
        segment={formModal.segment}
        onClose={closeFormModal}
        onSave={handleSaveSegment}
      />

      {/* Manage Countries Modal */}
      <ManageCountriesModal
        isOpen={countriesModal.isOpen}
        segment={countriesModal.segment}
        allCountries={allCountries}
        onClose={closeCountriesModal}
        onSave={handleAssignCountries}
      />

      {/* Usage Modal */}
      <SegmentUsageModal
        isOpen={usageModal.isOpen}
        segment={usageModal.segment}
        services={usageModal.services}
        loading={usageModal.loading}
        onClose={closeUsageModal}
      />
    </div>
  );
}
