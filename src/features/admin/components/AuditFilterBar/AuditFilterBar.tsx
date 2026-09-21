import type { ChangeEvent } from 'react';
import type { AuditQuery, AuditModule, AuditSeverity, AuditStatus } from '../../services/audit.types';
import { Button } from '@/components';
import styles from './AuditFilterBar.module.css';

export interface AuditFilterBarProps {
  query: AuditQuery;
  onQueryChange: (newQuery: Partial<AuditQuery>) => void;
  onReset: () => void;
  onRefresh: () => void;
  onExport: () => void;
  exportLoading?: boolean;
}

export function AuditFilterBar({
  query,
  onQueryChange,
  onReset,
  onRefresh,
  onExport,
  exportLoading = false,
}: AuditFilterBarProps) {
  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    onQueryChange({ search: e.target.value });
  };

  const handleModuleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ module: e.target.value as AuditModule | 'all' });
  };

  const handleSeverityChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ severity: e.target.value as AuditSeverity | 'all' });
  };

  const handleStatusChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ status: e.target.value as AuditStatus | 'all' });
  };

  const handleDateRangeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ dateRange: e.target.value as 'all' | 'today' | '7days' | '30days' });
  };

  const hasActiveFilters =
    Boolean(query.search) ||
    query.module !== 'all' ||
    query.severity !== 'all' ||
    query.status !== 'all' ||
    query.dateRange !== 'all';

  return (
    <div className={styles.filterContainer}>
      <div className={styles.topRow}>
        {/* Search input */}
        <div className={styles.searchWrapper}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Tìm theo Mã log, Tác nhân, Đối tượng, IP..."
            value={query.search ?? ''}
            onChange={handleSearchChange}
          />
          {query.search && (
            <button
              type="button"
              className={styles.clearSearchBtn}
              onClick={() => onQueryChange({ search: '' })}
              title="Xóa tìm kiếm"
            >
              ✕
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className={styles.actionsGroup}>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            title="Tải lại nhật ký mới nhất"
          >
            🔄 Làm mới
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={onExport}
            disabled={exportLoading}
            title="Trích xuất báo cáo kiểm toán"
          >
            {exportLoading ? '⏳ Đang xuất...' : '📥 Xuất dữ liệu'}
          </Button>
        </div>
      </div>

      <div className={styles.bottomRow}>
        <div className={styles.filtersGroup}>
          {/* Phân hệ */}
          <div className={styles.filterItem}>
            <label className={styles.filterLabel}>Phân hệ:</label>
            <select
              className={styles.select}
              value={query.module ?? 'all'}
              onChange={handleModuleChange}
            >
              <option value="all">Tất cả phân hệ</option>
              <option value="AUTH">Xác thực & Phiên (Auth)</option>
              <option value="PRICE_SHEET">Bảng giá lưu trú</option>
              <option value="APPROVAL">Phê duyệt giá</option>
              <option value="RULES">Quy tắc & Ngoại lệ</option>
              <option value="QUOTATION">Báo giá Tour</option>
              <option value="SEGMENTS">Phân khúc Quốc tịch</option>
              <option value="PARTNERS">Đối tác & Khách sạn</option>
              <option value="SYSTEM">Quản trị hệ thống</option>
            </select>
          </div>

          {/* Mức độ */}
          <div className={styles.filterItem}>
            <label className={styles.filterLabel}>Mức độ:</label>
            <select
              className={styles.select}
              value={query.severity ?? 'all'}
              onChange={handleSeverityChange}
            >
              <option value="all">Tất cả mức độ</option>
              <option value="low">Thấp (Low)</option>
              <option value="medium">Trung bình (Medium)</option>
              <option value="high">Cao (High)</option>
              <option value="critical">Nghiêm trọng (Critical)</option>
            </select>
          </div>

          {/* Trạng thái */}
          <div className={styles.filterItem}>
            <label className={styles.filterLabel}>Trạng thái:</label>
            <select
              className={styles.select}
              value={query.status ?? 'all'}
              onChange={handleStatusChange}
            >
              <option value="all">Tất cả kết quả</option>
              <option value="SUCCESS">Thành công (SUCCESS)</option>
              <option value="FAILED">Thất bại (FAILED)</option>
              <option value="WARNING">Cảnh báo (WARNING)</option>
            </select>
          </div>

          {/* Khoảng thời gian */}
          <div className={styles.filterItem}>
            <label className={styles.filterLabel}>Thời gian:</label>
            <select
              className={styles.select}
              value={query.dateRange ?? 'all'}
              onChange={handleDateRangeChange}
            >
              <option value="all">Toàn bộ thời gian</option>
              <option value="today">Hôm nay (24h)</option>
              <option value="7days">7 ngày gần nhất</option>
              <option value="30days">30 ngày gần nhất</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className={styles.resetBtn}
            onClick={onReset}
            title="Xóa toàn bộ tiêu chí lọc"
          >
            ✕ Xóa bộ lọc
          </button>
        )}
      </div>
    </div>
  );
}
