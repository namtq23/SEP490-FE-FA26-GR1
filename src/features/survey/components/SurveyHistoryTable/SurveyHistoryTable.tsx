import type { Id } from '@/types/common';
import { DataTable, type Column } from '@/components/DataTable';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import type { HotelSurvey, SurveyCriterion } from '../../services/survey.types';
import { formatDate, SCORE_LABELS, STATUS_META, VERDICT_META } from '../../utils/surveyScore';
import { ScoreBar } from '../ScoreBar';
import styles from './SurveyHistoryTable.module.css';

interface SurveyHistoryTableProps {
  surveys: HotelSurvey[];
  criteria: SurveyCriterion[];
  loading?: boolean;
  onOpenDetail: (id: Id) => void;
}

export function SurveyHistoryTable({ surveys, criteria, loading, onOpenDetail }: SurveyHistoryTableProps) {
  const columns: Column<HotelSurvey>[] = [
    {
      key: 'date',
      header: 'Ngày khảo sát',
      width: 130,
      render: (s) => (
        <div className={styles.stack}>
          <strong>{formatDate(s.surveyDate)}</strong>
          <span className={styles.muted}>{s.code}</span>
        </div>
      ),
    },
    {
      key: 'hotel',
      header: 'Khách sạn',
      render: (s) => (
        <div className={styles.stack}>
          <strong>
            {s.hotelName} <span className={styles.stars}>{'★'.repeat(s.hotelStar)}</span>
          </strong>
          <span className={styles.muted}>
            📍 {s.area} · 📷 {s.photoCount} ảnh
          </span>
        </div>
      ),
    },
    {
      key: 'criteria',
      header: 'Điểm theo tiêu chí',
      render: (s) => (
        <div className={styles.heatStrip}>
          {criteria.map((c) => {
            const score = s.scores.find((x) => x.criterionId === c.id)?.score;
            return (
              <span
                key={c.id}
                className={`${styles.heatCell} ${score ? styles[`score${score}`] : ''}`}
                title={`${c.name}: ${score ?? '—'}/5${score ? ` (${SCORE_LABELS[score]})` : ''}`}
              >
                {score ?? '·'}
              </span>
            );
          })}
        </div>
      ),
    },
    { key: 'overall', header: 'Điểm tổng', width: 170, render: (s) => <ScoreBar score={s.overallScore} /> },
    {
      key: 'verdict',
      header: 'Kết luận',
      render: (s) => <Badge variant={VERDICT_META[s.verdict].variant}>{VERDICT_META[s.verdict].label}</Badge>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (s) => <Badge variant={STATUS_META[s.status].variant}>{STATUS_META[s.status].label}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (s) => (
        <Button type="button" variant="secondary" size="sm" onClick={() => onOpenDetail(s.id)}>
          Xem chi tiết
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={surveys}
      loading={loading}
      emptyMessage="Không có phiếu khảo sát nào phù hợp bộ lọc"
    />
  );
}
