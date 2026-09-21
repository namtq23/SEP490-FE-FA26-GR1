import { Button, Spinner } from '@/components';
import { useSharedRules } from '../../hooks/useSharedRules';
import {
  SharedRuleStats,
  SharedRuleTable,
  SharedRuleDetailModal,
  ApproveRuleModal,
  RejectRuleModal,
} from '../../components';
import type { DepartmentSource, SharedRuleStatus } from '../../services/sharedRule.types';
import styles from './SharedRuleApprovalPage.module.css';

export function SharedRuleApprovalPage() {
  const {
    stats,
    rules,
    total,
    page,
    setPage,
    pageSize,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    deptFilter,
    setDeptFilter,
    loading,
    actionLoading,
    error,
    selectedRule,
    activeModal,
    openDetail,
    openApprove,
    openReject,
    closeModal,
    handleApprove,
    handleReject,
    reload,
  } = useSharedRules();

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.titleArea}>
          <div className={styles.iconBadge}>⚖️</div>
          <div>
            <h1 className={styles.title}>Phê duyệt Quy tắc Giá dùng chung</h1>
            <p className={styles.subtitle}>
              Tổng quản ERP • Phê duyệt các chính sách phụ thu Lễ Tết, biên độ lợi nhuận sàn, FOC & phụ phí liên ngành
            </p>
          </div>
        </div>

        <div className={styles.actionsBar}>
          <Button variant="ghost" size="sm" onClick={reload}>
            🔄 Làm mới
          </Button>
        </div>
      </header>

      {error && <div className={styles.errorWrap}>Có lỗi xảy ra: {error}</div>}

      {/* Stats row */}
      {stats && (
        <SharedRuleStats
          stats={stats}
          activeFilter={statusFilter}
          onFilterChange={(st) => {
            setStatusFilter(st);
            setPage(1);
          }}
        />
      )}

      {/* Filters */}
      <div className={styles.filtersRow}>
        <div className={styles.searchWrap}>
          <input
            type="text"
            placeholder="Tìm theo tên quy tắc, mã quy tắc, người gửi hoặc phạm vi áp dụng..."
            className={styles.searchInput}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className={styles.selectBox}
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value as DepartmentSource | 'all');
            setPage(1);
          }}
        >
          <option value="all">Tất cả Phòng ban đề xuất</option>
          <option value="company_wide">Toàn hệ thống (Liên ngành)</option>
          <option value="accommodation">Phòng Lưu trú</option>
          <option value="transport">Phòng Xe & Vận chuyển</option>
          <option value="restaurant">Phòng Nhà hàng</option>
          <option value="attraction">Phòng Cảnh điểm</option>
        </select>

        <select
          className={styles.selectBox}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as SharedRuleStatus | 'all');
            setPage(1);
          }}
        >
          <option value="all">Tất cả Trạng thái</option>
          <option value="pending">Chờ Tổng quản duyệt</option>
          <option value="approved">Đã phê duyệt áp dụng</option>
          <option value="rejected">Đã từ chối</option>
        </select>
      </div>

      {/* Main Table */}
      {loading ? (
        <div className={styles.loadingWrap}>
          <Spinner text="Đang tải danh sách quy tắc dùng chung..." />
        </div>
      ) : (
        <>
          <SharedRuleTable
            rules={rules}
            onViewDetail={openDetail}
            onApprove={openApprove}
            onReject={openReject}
          />

          {/* Pagination */}
          <div className={styles.pagination}>
            <span>
              Hiển thị {rules.length} / {total} quy tắc dùng chung
            </span>
            <div className={styles.pageControls}>
              <Button
                variant="ghost"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
              >
                ← Trước
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={page * pageSize >= total}
                onClick={() => setPage((p) => p + 1)}
              >
                Sau →
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Modals */}
      <SharedRuleDetailModal
        isOpen={activeModal === 'detail'}
        rule={selectedRule}
        onClose={closeModal}
        onApprove={openApprove}
        onReject={openReject}
      />

      <ApproveRuleModal
        isOpen={activeModal === 'approve'}
        rule={selectedRule}
        onClose={closeModal}
        onConfirm={handleApprove}
        loading={actionLoading}
      />

      <RejectRuleModal
        isOpen={activeModal === 'reject'}
        rule={selectedRule}
        onClose={closeModal}
        onConfirm={handleReject}
        loading={actionLoading}
      />
    </div>
  );
}
