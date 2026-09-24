import type { CriterionScore, SurveyCriterion } from '../../services/survey.types';
import { SCORE_LABELS, scoreTone } from '../../utils/surveyScore';
import styles from './CriteriaScoreList.module.css';

interface CriteriaScoreListProps {
  criteria: SurveyCriterion[];
  scores: CriterionScore[];
  previousScores?: CriterionScore[];
}

function Delta({ current, previous }: { current: number; previous?: number }) {
  if (previous === undefined) return null;
  const diff = current - previous;
  if (diff === 0) return <span className={styles.deltaSame} title={`Lần trước: ${previous}`}>= {previous}</span>;
  return (
    <span className={diff > 0 ? styles.deltaUp : styles.deltaDown} title={`Lần trước: ${previous}`}>
      {diff > 0 ? '▲' : '▼'} {Math.abs(diff)}
    </span>
  );
}

/** Điểm từng tiêu chí (1–5) kèm trọng số, nhận xét và chênh lệch so với lần khảo sát trước. */
export function CriteriaScoreList({ criteria, scores, previousScores }: CriteriaScoreListProps) {
  return (
    <ul className={styles.list}>
      {criteria.map((c) => {
        const item = scores.find((s) => s.criterionId === c.id);
        const previous = previousScores?.find((s) => s.criterionId === c.id)?.score;
        return (
          <li key={c.id} className={styles.row}>
            <div className={styles.info}>
              <span className={styles.name}>
                {c.name} <span className={styles.weight}>{c.weight}%</span>
              </span>
              <span className={styles.description}>{c.description}</span>
              {item?.comment && <span className={styles.comment}>💬 {item.comment}</span>}
            </div>

            {item ? (
              <div className={styles.scoreArea}>
                <div className={styles.dots} aria-label={`${item.score} trên 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={`${styles.dot} ${n <= item.score ? styles[scoreTone(item.score)] : ''}`}
                    />
                  ))}
                </div>
                <span className={styles.scoreText}>
                  <strong>{item.score}</strong>/5 · {SCORE_LABELS[item.score]}
                </span>
                <Delta current={item.score} previous={previous} />
              </div>
            ) : (
              <span className={styles.description}>Chưa chấm</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
