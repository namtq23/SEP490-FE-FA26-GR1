import { scoreTone } from '../../utils/surveyScore';
import styles from './ScoreBar.module.css';

interface ScoreBarProps {
  score: number; // thang 5
  size?: 'sm' | 'lg';
}

/** Thanh điểm thang 5, đổi màu theo mức: tốt (≥4) / đạt (≥3) / kém. */
export function ScoreBar({ score, size = 'sm' }: ScoreBarProps) {
  const tone = scoreTone(score);
  return (
    <div className={`${styles.wrapper} ${styles[size]}`} title={`${score.toFixed(2)} / 5`}>
      <span className={`${styles.value} ${styles[tone]}`}>{score.toFixed(2)}</span>
      <div className={styles.track}>
        <div className={`${styles.fill} ${styles[`${tone}Fill`]}`} style={{ width: `${(score / 5) * 100}%` }} />
      </div>
    </div>
  );
}
