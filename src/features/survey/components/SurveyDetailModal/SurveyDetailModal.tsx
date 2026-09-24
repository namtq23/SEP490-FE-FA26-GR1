import { Modal, ModalFooter } from '@/components/Modal';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import type { HotelSurveyDetail, SurveyCriterion } from '../../services/survey.types';
import { formatDate, STATUS_META, VERDICT_META } from '../../utils/surveyScore';
import { ScoreBar } from '../ScoreBar';
import { CriteriaScoreList } from '../CriteriaScoreList';
import styles from './SurveyDetailModal.module.css';

interface SurveyDetailModalProps {
  survey: HotelSurveyDetail | null;
  criteria: SurveyCriterion[];
  onClose: () => void;
}

export function SurveyDetailModal({ survey, criteria, onClose }: SurveyDetailModalProps) {
  if (!survey) return null;
  const prev = survey.previousSurvey;
  const overallDiff = prev ? Math.round((survey.overallScore - prev.overallScore) * 100) / 100 : 0;

  return (
    <Modal title={`Phiếu khảo sát ${survey.code}`} onClose={onClose} size="xl">
      <div className={styles.header}>
        <div className={styles.hotel}>
          <h3 className={styles.hotelName}>
            {survey.hotelName} <span className={styles.stars}>{'★'.repeat(survey.hotelStar)}</span>
          </h3>
          <span className={styles.meta}>
            📍 {survey.area} · 🗓️ {formatDate(survey.surveyDate)} · 👤 {survey.surveyorName} · 📷 {survey.photoCount} ảnh
          </span>
          <div className={styles.badges}>
            <Badge variant={VERDICT_META[survey.verdict].variant}>{VERDICT_META[survey.verdict].label}</Badge>
            <Badge variant={STATUS_META[survey.status].variant}>{STATUS_META[survey.status].label}</Badge>
          </div>
        </div>

        <div className={styles.overall}>
          <span className={styles.overallLabel}>Điểm tổng (có trọng số)</span>
          <ScoreBar score={survey.overallScore} size="lg" />
          {prev ? (
            <span className={overallDiff >= 0 ? styles.up : styles.down}>
              {overallDiff >= 0 ? '▲' : '▼'} {Math.abs(overallDiff).toFixed(2)} so với lần khảo sát{' '}
              {formatDate(prev.surveyDate)} ({prev.overallScore.toFixed(2)})
            </span>
          ) : (
            <span className={styles.meta}>Lần khảo sát đầu tiên của khách sạn này</span>
          )}
        </div>
      </div>

      <p className={styles.summary}>{survey.summary}</p>

      <h4 className={styles.sectionTitle}>
        Điểm theo tiêu chí {prev && <span className={styles.sectionHint}>(▲▼ so với lần khảo sát trước)</span>}
      </h4>
      <CriteriaScoreList criteria={criteria} scores={survey.scores} previousScores={prev?.scores} />

      <div className={styles.columns}>
        <div className={styles.strengths}>
          <h4 className={styles.sectionTitle}>👍 Điểm mạnh</h4>
          {survey.strengths.length ? (
            <ul>{survey.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
          ) : (
            <span className={styles.meta}>Không ghi nhận</span>
          )}
        </div>
        <div className={styles.issues}>
          <h4 className={styles.sectionTitle}>⚠️ Vấn đề cần lưu ý</h4>
          {survey.issues.length ? (
            <ul>{survey.issues.map((s) => <li key={s}>{s}</li>)}</ul>
          ) : (
            <span className={styles.meta}>Không ghi nhận</span>
          )}
        </div>
      </div>

      {survey.reviewedBy && (
        <div className={styles.review}>
          <strong>Nhận xét của {survey.reviewedBy}:</strong> {survey.reviewNote}
        </div>
      )}

      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      </ModalFooter>
    </Modal>
  );
}
