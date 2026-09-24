import type { AuditQuery, AuditModule } from '../../services/audit.types';
import styles from './AuditFilterBar.module.css';

export interface AuditFilterBarProps {
  query: AuditQuery;
  onQueryChange: (newQuery: Partial<AuditQuery>) => void;
  onReset: () => void;
}

export function AuditFilterBar({ query, onQueryChange, onReset }: AuditFilterBarProps) {
  const hasActiveFilters =
    Boolean(query.search) || query.module !== 'all' || query.dateRange !== 'all';

  return (
    <div className={styles.filterContainer}>
      <div className={styles.row}>
        <div className={styles.filtersGroup}>
          <div className={styles.searchWrapper}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Tìm theo người thực hiện, đối tượng, mô tả..."
              value={query.search ?? ''}
              onChange={(e) => onQueryChange({ search: e.target.value })}
            />
          </div>

          <div className={styles.filterItem}>
            <label className={styles.filterLabel}>Phân hệ:</label>
            <select
              className={styles.select}
              value={query.module ?? 'all'}
              onChange={(e) => onQueryChange({ module: e.target.value as AuditModule | 'all' })}
            >
              <option value="all">Tất cả phân hệ</option>
              <option value="AUTH">Đăng nhập</option>
              <option value="PRICE_SHEET">Bảng giá lưu trú</option>
              <option value="APPROVAL">Phê duyệt giá</option>
              <option value="RULES">Quy tắc & Ngoại lệ</option>
              <option value="QUOTATION">Báo giá Tour</option>
              <option value="SEGMENTS">Phân khúc Quốc tịch</option>
              <option value="PARTNERS">Đối tác & Khách sạn</option>
              <option value="SYSTEM">Quản trị hệ thống</option>
            </select>
          </div>

          <div className={styles.filterItem}>
            <label className={styles.filterLabel}>Thời gian:</label>
            <select
              className={styles.select}
              value={query.dateRange ?? 'all'}
              onChange={(e) =>
                onQueryChange({ dateRange: e.target.value as AuditQuery['dateRange'] })
              }
            >
              <option value="all">Toàn bộ thời gian</option>
              <option value="today">Hôm nay</option>
              <option value="7days">7 ngày gần nhất</option>
              <option value="30days">30 ngày gần nhất</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <button type="button" className={styles.resetBtn} onClick={onReset}>
            ✕ Xóa bộ lọc
          </button>
        )}
      </div>
    </div>
  );
}
