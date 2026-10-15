import type { SurveyCriterion, SurveyScore, SurveyVerdict } from '../services/survey.types';

/** Điểm tổng = trung bình có trọng số các tiêu chí đã chấm (thang 5, làm tròn 2 số lẻ). */
export function weightedScore(scores: SurveyScore[], criteria: SurveyCriterion[]): number | null {
  let weighted = 0;
  let totalWeight = 0;
  for (const c of criteria) {
    const s = scores.find((x) => x.criterionId === c.id)?.score;
    if (s == null) continue;
    weighted += s * c.weight;
    totalWeight += c.weight;
  }
  return totalWeight === 0 ? null : Math.round((weighted / totalWeight) * 100) / 100;
}

/** ≥4 khuyến nghị · 3–3,99 có điều kiện · <3 không khuyến nghị. */
export function verdictOf(score: number): SurveyVerdict {
  if (score >= 4) return 'recommended';
  if (score >= 3) return 'conditional';
  return 'not_recommended';
}

export const VERDICT_LABELS: Record<SurveyVerdict, string> = {
  recommended: 'Khuyến nghị',
  conditional: 'Có điều kiện',
  not_recommended: 'Không khuyến nghị',
};

export const VERDICT_THRESHOLDS_NOTE = '≥ 4 khuyến nghị · 3–3,99 có điều kiện · < 3 không khuyến nghị';

/** Số tiêu chí chưa chấm ("Nộp" chỉ sáng khi đủ 8 điểm). */
export function unscoredCount(scores: SurveyScore[], criteria: SurveyCriterion[]): number {
  return criteria.filter((c) => scores.find((s) => s.criterionId === c.id)?.score == null).length;
}

/** Chênh lệch so với lần trước (▲ dương, ▼ âm); null nếu không có lần trước. */
export function scoreDelta(current: number | null, previous: number | null | undefined): number | null {
  if (current === null || previous == null) return null;
  return Math.round((current - previous) * 100) / 100;
}

/** Tổng trọng số phải bằng 100. */
export function weightsValid(criteria: SurveyCriterion[]): boolean {
  return criteria.reduce((s, c) => s + c.weight, 0) === 100;
}
