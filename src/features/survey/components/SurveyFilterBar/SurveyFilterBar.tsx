import type { SurveyFilters } from '../../hooks/useSurveyHistory';
import type { SurveyVerdict } from '../../services/survey.types';
import { VERDICT_META } from '../../utils/surveyScore';
import styles from './SurveyFilterBar.module.css';

interface SurveyFilterBarProps {
  filters: SurveyFilters;
  years: string[];
  resultCount: number;
  totalCount: number;
  onChange: (patch: Partial<SurveyFilters>) => void;
  onReset: () => void;
}

export function SurveyFilterBar({ filters, years, resultCount, totalCount, onChange, onReset }: SurveyFilterBarProps) {
  const isFiltered = filters.search !== '' || filters.verdict !== 'all' || filters.year !== 'all';

  return (
    <div className={styles.bar}>
      <input
        className={styles.search}
        type="search"
        placeholder="Tìm theo tên khách sạn, khu vực hoặc mã phiếu…"
        value={filters.search}
        onChange={(e) => onChange({ search: e.target.value })}
      />
      <select
        className={styles.select}
        value={filters.verdict}
        onChange={(e) => onChange({ verdict: e.target.value as SurveyVerdict | 'all' })}
        aria-label="Lọc theo kết luận"
      >
        <option value="all">Tất cả kết luận</option>
        {(Object.keys(VERDICT_META) as SurveyVerdict[]).map((v) => (
          <option key={v} value={v}>
            {VERDICT_META[v].label}
          </option>
        ))}
      </select>
      <select
        className={styles.select}
        value={filters.year}
        onChange={(e) => onChange({ year: e.target.value })}
        aria-label="Lọc theo năm"
      >
        <option value="all">Tất cả các năm</option>
        {years.map((y) => (
          <option key={y} value={y}>
            Năm {y}
          </option>
        ))}
      </select>
      <span className={styles.count}>
        {resultCount}/{totalCount} phiếu
        {isFiltered && (
          <button type="button" className={styles.reset} onClick={onReset}>
            Xoá lọc
          </button>
        )}
      </span>
    </div>
  );
}
