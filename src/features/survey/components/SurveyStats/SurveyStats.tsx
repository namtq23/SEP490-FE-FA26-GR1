import type { SurveyHistoryStats } from '../../hooks/useSurveyHistory';
import styles from './SurveyStats.module.css';

interface SurveyStatsProps {
  stats: SurveyHistoryStats;
}

export function SurveyStats({ stats }: SurveyStatsProps) {
  const cards = [
    { icon: '📋', label: 'Lượt khảo sát', value: stats.totalSurveys, unit: 'phiếu', hint: 'Tính cả phiếu nháp' },
    { icon: '🏨', label: 'Khách sạn đã khảo sát', value: stats.hotelsSurveyed, unit: 'khách sạn', hint: 'Không tính trùng' },
    { icon: '⭐', label: 'Điểm trung bình', value: stats.averageScore.toFixed(2), unit: '/ 5', hint: 'Các phiếu đã nộp' },
    { icon: '✅', label: 'Tỷ lệ đề xuất hợp tác', value: `${stats.recommendedRate}%`, unit: '', hint: 'Điểm tổng ≥ 4.0' },
  ];

  return (
    <div className={styles.grid}>
      {cards.map((card) => (
        <div key={card.label} className={styles.card}>
          <div className={styles.header}>
            <span className={styles.label}>{card.label}</span>
            <span className={styles.icon}>{card.icon}</span>
          </div>
          <div className={styles.valueRow}>
            <span className={styles.value}>{card.value}</span>
            {card.unit && <span className={styles.unit}>{card.unit}</span>}
          </div>
          <span className={styles.hint}>{card.hint}</span>
        </div>
      ))}
    </div>
  );
}
