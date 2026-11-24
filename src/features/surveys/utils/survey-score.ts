import type { SurveyCriterion, SurveyScore, SurveyVerdict } from '../services/survey.types';

/** Điểm tổng = trung bình có trọng số (hoặc trung bình cộng nếu không có trọng số) các tiêu chí đã chấm (thang 5, làm tròn 2 số lẻ). */
export function weightedScore(scores: SurveyScore[], criteria: SurveyCriterion[]): number | null {
  let weighted = 0;
  let totalWeight = 0;
  let unweightedSum = 0;
  let unweightedCount = 0;

  for (const c of criteria) {
    const s = scores.find((x) => x.criterionId === c.id)?.score;
    if (s == null) continue;
    const w = c.weight ?? 0;
    if (w > 0) {
      weighted += s * w;
      totalWeight += w;
    } else {
      unweightedSum += s;
      unweightedCount += 1;
    }
  }

  // Nếu tất cả tiêu chí đều có trọng số
  if (totalWeight > 0 && unweightedCount === 0) {
    return Math.round((weighted / totalWeight) * 100) / 100;
  }

  // Nếu có cả tiêu chí trọng số và tiêu chí tự do không trọng số, hoặc toàn bộ không trọng số
  if (totalWeight === 0 && unweightedCount > 0) {
    return Math.round((unweightedSum / unweightedCount) * 100) / 100;
  }

  if (totalWeight > 0 && unweightedCount > 0) {
    // Kết hợp: tính điểm các tiêu chí trọng số rồi coi các tiêu chí tự do chia đều
    const weightedAvg = weighted / totalWeight;
    const combinedAvg = (weightedAvg * totalWeight + (unweightedSum / unweightedCount) * (totalWeight * 0.25)) / (totalWeight * 1.25);
    return Math.round(combinedAvg * 100) / 100;
  }

  return null;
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

/** Tổng trọng số phải bằng 100 đối với các tiêu chí có trọng số. */
export function weightsValid(criteria: SurveyCriterion[]): boolean {
  return criteria.reduce((s, c) => s + (c.weight ?? 0), 0) === 100;
}
