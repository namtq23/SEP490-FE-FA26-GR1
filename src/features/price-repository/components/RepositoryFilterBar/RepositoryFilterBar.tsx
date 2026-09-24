import type { ChangeEvent } from 'react';
import type { PriceRepositoryQuery, ContractStatus } from '../../services/priceRepository.types';
import { Button } from '@/components';
import styles from './RepositoryFilterBar.module.css';

interface RepositoryFilterBarProps {
  query: PriceRepositoryQuery;
  onQueryChange: (params: Partial<PriceRepositoryQuery>) => void;
  onReset: () => void;
  onExportClick: () => void;
  loading?: boolean;
}

export function RepositoryFilterBar({
  query,
  onQueryChange,
  onReset,
  onExportClick,
  loading,
}: RepositoryFilterBarProps) {
  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    onQueryChange({ search: e.target.value });
  };

  const handleYearChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    onQueryChange({ year: val === 'all' ? 'all' : Number(val) });
  };

  const handleAreaChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ area: e.target.value });
  };

  const handleStarChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    onQueryChange({ star: val === 'all' ? 'all' : (Number(val) as 3 | 4 | 5) });
  };

  const handleStatusChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ contractStatus: e.target.value as ContractStatus | 'all' });
  };

  const hasActiveFilters =
    Boolean(query.search) ||
    query.year !== 'all' ||
    query.area !== 'all' ||
    query.star !== 'all' ||
    query.contractStatus !== 'all';

  return (
    <div className={styles.filterContainer}>
      <div className={styles.topRow}>
        <div className={styles.searchBox}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Tìm theo tên khách sạn, mã bảng giá, số hợp đồng..."
            value={query.search ?? ''}
            onChange={handleSearchChange}
          />
        </div>

        <div className={styles.actionsGroup}>
          <Button
            variant="secondary"
            size="md"
            icon="📥"
            onClick={onExportClick}
          >
            Xuất Kho dữ liệu (Excel/PDF)
          </Button>
        </div>
      </div>

      <div className={styles.filtersRow}>
        <div className={styles.filterItem}>
          <span className={styles.filterLabel}>Năm áp dụng:</span>
          <select
            className={styles.selectInput}
            value={query.year ?? 'all'}
            onChange={handleYearChange}
          >
            <option value="all">Tất cả năm</option>
            <option value="2026">Năm 2026 (Hiện hành)</option>
            <option value="2025">Năm 2025</option>
            <option value="2024">Năm 2024</option>
          </select>
        </div>

        <div className={styles.filterItem}>
          <span className={styles.filterLabel}>Khu vực:</span>
          <select
            className={styles.selectInput}
            value={query.area ?? 'all'}
            onChange={handleAreaChange}
          >
            <option value="all">Tất cả khu vực</option>
            <option value="Đà Nẵng">Đà Nẵng</option>
            <option value="Phú Quốc">Phú Quốc</option>
            <option value="Nha Trang">Nha Trang</option>
            <option value="Hà Nội">Hà Nội</option>
            <option value="Hạ Long">Hạ Long</option>
          </select>
        </div>

        <div className={styles.filterItem}>
          <span className={styles.filterLabel}>Hạng sao:</span>
          <select
            className={styles.selectInput}
            value={query.star ?? 'all'}
            onChange={handleStarChange}
          >
            <option value="all">Tất cả sao</option>
            <option value="5">5 sao (Quốc tế / Local)</option>
            <option value="4">4 sao</option>
            <option value="3">3 sao</option>
          </select>
        </div>

        <div className={styles.filterItem}>
          <span className={styles.filterLabel}>Tình trạng hợp đồng:</span>
          <select
            className={styles.selectInput}
            value={query.contractStatus ?? 'all'}
            onChange={handleStatusChange}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hiệu lực</option>
            <option value="expiring_soon">Sắp hết hạn (&lt;30 ngày)</option>
            <option value="expired">Đã hết hạn</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className={styles.clearFilterBtn}
            onClick={onReset}
            disabled={loading}
          >
            ✕ Xóa bộ lọc
          </button>
        )}
      </div>
    </div>
  );
}
