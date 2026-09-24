import type { BadgeVariant } from '@/components/Badge';
import type { CriterionScore, SurveyCriterion, SurveyStatus, SurveyVerdict } from '../services/survey.types';

/** Điểm tổng = trung bình có trọng số (thang 5). Backend thật cũng phải tính theo công thức này. */
export function computeOverallScore(scores: CriterionScore[], criteria: SurveyCriterion[]): number {
  let weighted = 0;
  let totalWeight = 0;
  for (const c of criteria) {
    const s = scores.find((x) => x.criterionId === c.id);
    if (!s) continue;
    weighted += s.score * c.weight;
    totalWeight += c.weight;
  }
  return totalWeight === 0 ? 0 : Math.round((weighted / totalWeight) * 100) / 100;
}

/** ≥ 4.0: đề xuất · 3.0 – 3.99: có điều kiện · < 3.0: không đề xuất */
export function verdictFromScore(overall: number): SurveyVerdict {
  if (overall >= 4) return 'recommended';
  if (overall >= 3) return 'conditional';
  return 'not_recommended';
}

export const VERDICT_META: Record<SurveyVerdict, { label: string; variant: BadgeVariant }> = {
  recommended: { label: 'Đề xuất hợp tác', variant: 'success' },
  conditional: { label: 'Hợp tác có điều kiện', variant: 'warning' },
  not_recommended: { label: 'Không đề xuất', variant: 'danger' },
};

export const STATUS_META: Record<SurveyStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: 'Bản nháp', variant: 'default' },
  submitted: { label: 'Chờ Manager xem', variant: 'info' },
  reviewed: { label: 'Đã xác nhận', variant: 'primary' },
};

export const SCORE_LABELS: Record<number, string> = {
  1: 'Rất kém',
  2: 'Kém',
  3: 'Đạt',
  4: 'Tốt',
  5: 'Rất tốt',
};

/** Mức màu theo điểm (dùng cho thanh điểm) */
export function scoreTone(score: number): 'good' | 'fair' | 'poor' {
  if (score >= 4) return 'good';
  if (score >= 3) return 'fair';
  return 'poor';
}

export const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};
