import type { Hotel, MarketSegment, PriceSheet, Season } from '../../services/price.types';
import { computeEntryProgress, type EntryStepKey } from './entryProgress';
import styles from './EntryProgressBreadcrumb.module.css';

interface EntryProgressBreadcrumbProps {
  hotel?: Hotel;
  season?: Season;
  segments: MarketSegment[];
  sheet?: PriceSheet;
  onGoToStep: (step: EntryStepKey) => void;
}

const STATE_ICON = { done: '✓', error: '!', current: '', todo: '' } as const;

export function EntryProgressBreadcrumb({
  hotel,
  season,
  segments,
  sheet,
  onGoToStep,
}: EntryProgressBreadcrumbProps) {
  const { steps, doneCount, total } = computeEntryProgress({ hotel, season, segments, sheet });
  const percent = Math.round((doneCount / total) * 100);

  return (
    <nav className={styles.container} aria-label="Tiến trình nhập bảng giá">
      <ol className={styles.list}>
        {steps.map((step, index) => (
          <li key={step.key} className={styles.item}>
            <button
              type="button"
              className={`${styles.step} ${styles[step.state]}`}
              aria-current={step.state === 'current' || step.state === 'error' ? 'step' : undefined}
              onClick={() => onGoToStep(step.key)}
              title={`${step.label}: ${step.detail}`}
            >
              <span className={styles.dot}>{STATE_ICON[step.state] || index + 1}</span>
              <span className={styles.text}>
                <span className={styles.label}>{step.label}</span>
                <span className={styles.detail}>{step.detail}</span>
              </span>
            </button>
            {index < steps.length - 1 && (
              <span className={styles.separator} aria-hidden="true">
                ›
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className={styles.summary}>
        <span className={styles.summaryText}>
          Hoàn thành <strong>{doneCount}/{total}</strong> bước
        </span>
        <div className={styles.progressTrack}>
          <div className={styles.progressFill} style={{ width: `${percent}%` }} />
        </div>
      </div>
    </nav>
  );
}
