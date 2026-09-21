import type { ChangeEvent } from 'react';
import type { SegmentQuery, MarketRegion } from '../../services/segment.types';
import { Button } from '@/components';
import styles from './SegmentFilterBar.module.css';

interface SegmentFilterBarProps {
  query: SegmentQuery;
  onQueryChange: (params: Partial<SegmentQuery>) => void;
  onReset: () => void;
  onCreateClick: () => void;
  loading?: boolean;
}

export function SegmentFilterBar({
  query,
  onQueryChange,
  onReset,
  onCreateClick,
  loading,
}: SegmentFilterBarProps) {
  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    onQueryChange({ search: e.target.value });
  };

  const handleRegionChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ region: e.target.value as MarketRegion | 'all' });
  };

  const handleStatusChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    onQueryChange({
      isActive: val === 'all' ? 'all' : val === 'true',
    });
  };

  const hasActiveFilters =
    Boolean(query.search) ||
    query.region !== 'all' ||
    query.isActive !== 'all';

  return (
    <div className={styles.barContainer}>
      <div className={styles.topRow}>
        <div className={styles.searchBox}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Tìm theo tên phân khúc, mã code (EU_US, EAST_ASIA...), tên quốc gia..."
            value={query.search ?? ''}
            onChange={handleSearchChange}
          />
        </div>

        <Button
          variant="primary"
          size="md"
          icon="➕"
          onClick={onCreateClick}
        >
          Thêm phân khúc mới
        </Button>
      </div>

      <div className={styles.filtersRow}>
        <div className={styles.filterItem}>
          <span className={styles.filterLabel}>Vùng thị trường:</span>
          <select
            className={styles.selectInput}
            value={query.region ?? 'all'}
            onChange={handleRegionChange}
          >
            <option value="all">Tất cả vùng</option>
            <option value="inbound_longhaul">Inbound chặng dài (Âu, Mỹ, Úc)</option>
            <option value="inbound_shorthaul">Inbound chặng ngắn (Đông Bắc Á, ĐNA)</option>
            <option value="domestic">Thị trường nội địa (Việt Nam)</option>
            <option value="emerging">Thị trường mới nổi (Trung Đông, VIP)</option>
          </select>
        </div>

        <div className={styles.filterItem}>
          <span className={styles.filterLabel}>Trạng thái:</span>
          <select
            className={styles.selectInput}
            value={
              query.isActive === 'all' || query.isActive === undefined
                ? 'all'
                : String(query.isActive)
            }
            onChange={handleStatusChange}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="true">Đang áp dụng</option>
            <option value="false">Tạm dừng áp dụng</option>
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
