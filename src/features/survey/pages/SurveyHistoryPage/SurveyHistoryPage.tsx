import { useAuth } from '@/app/authContext';
import { Button } from '@/components/Button';
import { useSurveyHistory } from '../../hooks/useSurveyHistory';
import { SurveyStats, SurveyFilterBar, SurveyHistoryTable, SurveyDetailModal } from '../../components';
import styles from './SurveyHistoryPage.module.css';

export function SurveyHistoryPage() {
  const { user } = useAuth();
  const history = useSurveyHistory(user.id);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>📝 Lịch sử khảo sát khách sạn</h1>
          <p className={styles.subtitle}>
            Các phiếu đánh giá khách sạn bạn đã thực hiện theo bộ tiêu chí khảo sát chuẩn — xem lại điểm từng tiêu chí và
            so sánh với lần khảo sát trước.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={history.reload} disabled={history.loading}>
          🔄 Làm mới
        </Button>
      </header>

      {history.error && <div className={styles.error}>{history.error}</div>}

      <SurveyStats stats={history.stats} />

      <SurveyFilterBar
        filters={history.filters}
        years={history.years}
        resultCount={history.surveys.length}
        totalCount={history.totalCount}
        onChange={history.setFilters}
        onReset={history.resetFilters}
      />

      {history.criteria.length > 0 && (
        <div className={styles.legend}>
          <span className={styles.legendTitle}>Thứ tự ô điểm theo tiêu chí:</span>
          {history.criteria.map((c, i) => (
            <span key={c.id} className={styles.legendItem}>
              <strong>{i + 1}.</strong> {c.name} ({c.weight}%)
            </span>
          ))}
        </div>
      )}

      <SurveyHistoryTable
        surveys={history.surveys}
        criteria={history.criteria}
        loading={history.loading || history.detailLoading}
        onOpenDetail={history.openDetail}
      />

      <SurveyDetailModal survey={history.detail} criteria={history.criteria} onClose={history.closeDetail} />
    </div>
  );
}
