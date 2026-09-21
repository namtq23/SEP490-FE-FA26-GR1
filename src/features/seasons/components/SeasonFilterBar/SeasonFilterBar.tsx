import type { ChangeEvent } from 'react';
import type { SeasonFilterQuery, SeasonType, SeasonStatus } from '../../services/season.types';
import { Button } from '@/components';
import styles from './SeasonFilterBar.module.css';

interface SeasonFilterBarProps {
  query: SeasonFilterQuery;
  onQueryChange: (updates: Partial<SeasonFilterQuery>) => void;
  onReset: () => void;
  onCreateClick: () => void;
  loading?: boolean;
}

export function SeasonFilterBar({
  query,
  onQueryChange,
  onReset,
  onCreateClick,
  loading = false,
}: SeasonFilterBarProps) {
  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    onQueryChange({ search: e.target.value });
  };

  const handleTypeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ type: e.target.value as SeasonType | 'all' });
  };

  const handleYearChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    onQueryChange({ year: val === 'all' ? 'all' : Number(val) });
  };

  const handleStatusChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onQueryChange({ status: e.target.value as SeasonStatus | 'all' });
  };

  const isFiltered =
    Boolean(query.search) ||
    query.type !== 'all' ||
    query.year !== 'all' ||
    query.status !== 'all';

  return (
    <div className={styles.bar}>
      <div className={styles.filterGroup}>
        {/* Search input */}
        <div className={styles.searchBox}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Tìm theo tên mùa, mã mùa, mô tả..."
            value={query.search ?? ''}
            onChange={handleSearchChange}
          />
        </div>

        {/* Filter by Type */}
        <select
          className={styles.select}
          value={query.type ?? 'all'}
          onChange={handleTypeChange}
          aria-label="Lọc theo loại mùa"
        >
          <option value="all">Tất cả loại mùa</option>
          <option value="peak">🔥 Cao điểm (Peak)</option>
          <option value="off-peak">❄️ Thấp điểm (Off-peak)</option>
          <option value="shoulder">🍂 Trung điểm / Vai mùa (Shoulder)</option>
          <option value="holiday">🎉 Lễ Hội &amp; Tết (Holiday)</option>
        </select>

        {/* Filter by Year */}
        <select
          className={styles.select}
          value={query.year ?? 'all'}
          onChange={handleYearChange}
          aria-label="Lọc theo năm"
        >
          <option value="all">Tất cả năm</option>
          <option value="2027">Năm 2027</option>
          <option value="2026">Năm 2026</option>
          <option value="2025">Năm 2025</option>
        </select>

        {/* Filter by Status */}
        <select
          className={styles.select}
          value={query.status ?? 'all'}
          onChange={handleStatusChange}
          aria-label="Lọc theo trạng thái"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang áp dụng</option>
          <option value="upcoming">Sắp diễn ra</option>
          <option value="expired">Đã kết thúc</option>
          <option value="inactive">Tạm ngưng / Khóa</option>
        </select>

        {/* Reset button */}
        {isFiltered && (
          <Button variant="ghost" size="sm" onClick={onReset} disabled={loading}>
            ✕ Đặt lại
          </Button>
        )}
      </div>

      <div className={styles.actions}>
        <Button variant="primary" size="sm" onClick={onCreateClick}>
          + Thêm Mùa Mới
        </Button>
      </div>
    </div>
  );
}
