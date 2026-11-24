import type { Id, ISODate } from '@/types/common';
import type {
  Survey,
  SurveyCriterion,
  SurveyInput,
  SurveyScoreValue,
  SurveyVerdict,
} from '../services/survey.types';
import { scoreDelta, unscoredCount, verdictOf, weightedScore } from './survey-score';

/** Trạng thái phiếu đang sửa (ở client) — điểm và ghi chú theo id tiêu chí. */
export interface SurveyDraft {
  surveyDate: ISODate;
  scores: Record<Id, SurveyScoreValue | null>;
  notes: Record<Id, string>;
  generalNote: string;
}

export const SCORE_VALUES: SurveyScoreValue[] = [1, 2, 3, 4, 5];

export function emptyDraft(criteria: SurveyCriterion[], day: ISODate): SurveyDraft {
  return {
    surveyDate: day,
    scores: Object.fromEntries(criteria.map((c) => [c.id, null])),
    notes: Object.fromEntries(criteria.map((c) => [c.id, ''])),
    generalNote: '',
  };
}

export function draftFromSurvey(survey: Survey, criteria: SurveyCriterion[]): SurveyDraft {
  const byId = new Map(survey.scores.map((s) => [s.criterionId, s]));
  return {
    surveyDate: survey.surveyDate,
    scores: Object.fromEntries(criteria.map((c) => [c.id, byId.get(c.id)?.score ?? null])),
    notes: Object.fromEntries(criteria.map((c) => [c.id, byId.get(c.id)?.note ?? ''])),
    generalNote: survey.generalNote ?? '',
  };
}

export function draftToInput(draft: SurveyDraft, supplierId: Id, criteria: SurveyCriterion[]): SurveyInput {
  return {
    supplierId,
    surveyDate: draft.surveyDate,
    generalNote: draft.generalNote.trim() || undefined,
    scores: criteria.map((c) => ({
      criterionId: c.id,
      score: draft.scores[c.id] ?? null,
      note: draft.notes[c.id]?.trim() || undefined,
      criterionName: c.name,
      criterionDetail: c.detail,
      isCustom: c.isCustom,
    })),
  };
}

/** Điểm của một tiêu chí ở lần khảo sát trước. */
export function previousScoreOf(previous: Survey | null, criterionId: Id): SurveyScoreValue | null {
  return previous?.scores.find((s) => s.criterionId === criterionId)?.score ?? null;
}

export interface SurveySummary {
  score: number | null;
  verdict: SurveyVerdict | null;
  scored: number;
  total: number;
  left: number;
  previousScore: number | null;
  delta: number | null;
}

/** Thẻ tóm tắt: điểm có trọng số (2 số lẻ), kết luận theo ngưỡng, đã chấm x/8, ▲▼ so với lần trước. */
export function summarize(
  draft: SurveyDraft,
  criteria: SurveyCriterion[],
  previous: Survey | null,
): SurveySummary {
  const scores = criteria.map((c) => ({ criterionId: c.id, score: draft.scores[c.id] ?? null }));
  const score = weightedScore(scores, criteria);
  const left = unscoredCount(scores, criteria);
  const previousScore = previous ? weightedScore(previous.scores, criteria) : null;
  return {
    score,
    verdict: score === null ? null : verdictOf(score),
    scored: criteria.length - left,
    total: criteria.length,
    left,
    previousScore,
    delta: scoreDelta(score, previousScore),
  };
}

/** Phím "1"–"5" → điểm; phím khác → null. */
export function scoreFromKey(key: string): SurveyScoreValue | null {
  const n = Number(key);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? (n as SurveyScoreValue) : null;
}

/** ←/→ đổi điểm trong khoảng 1–5 (chưa chấm: → bắt đầu từ 1, ← từ 5). */
export function stepScore(current: SurveyScoreValue | null, dir: -1 | 1): SurveyScoreValue {
  if (current === null) return dir > 0 ? 1 : 5;
  return Math.min(5, Math.max(1, current + dir)) as SurveyScoreValue;
}

/** Ngày khảo sát hợp lệ: có ngày và không ở tương lai. */
export function surveyDateError(date: ISODate, day: ISODate): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Chọn ngày khảo sát';
  if (date > day) return 'Ngày khảo sát không ở tương lai';
  return null;
}

/** Lý do chưa nộp được ("Còn 1 tiêu chí chưa chấm"); null = nộp được. */
export function submitBlocker(summary: Pick<SurveySummary, 'left'>, dateError: string | null): string | null {
  if (summary.left > 0) return `Còn ${summary.left} tiêu chí chưa chấm`;
  return dateError;
}
