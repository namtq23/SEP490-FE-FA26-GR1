import { describe, expect, it } from 'vitest';
import type { Survey, SurveyCriterion, SurveyScoreValue } from '../services/survey.types';
import {
  draftFromSurvey,
  draftToInput,
  emptyDraft,
  previousScoreOf,
  scoreFromKey,
  stepScore,
  submitBlocker,
  summarize,
  surveyDateError,
} from './survey-form';

const criteria: SurveyCriterion[] = (
  [
    ['loc', 15],
    ['room', 20],
    ['clean', 15],
    ['service', 15],
    ['breakfast', 10],
    ['facility', 10],
    ['safety', 5],
    ['value', 10],
  ] as const
).map(([id, weight], i) => ({ id, code: id, name: id, weight, sortOrder: i }));

const previous = {
  id: 'prev',
  supplierId: 'sup-novotel',
  surveyDate: '2026-03-15',
  status: 'reviewed',
  scores: criteria.map((c, i) => ({
    criterionId: c.id,
    score: ([4, 4, 4, 4, 4, 3, 5, 3] as SurveyScoreValue[])[i],
  })),
} as unknown as Survey;

const withScores = (values: (SurveyScoreValue | null)[]) => {
  const d = emptyDraft(criteria, '2026-10-07');
  criteria.forEach((c, i) => (d.scores[c.id] = values[i]));
  return d;
};

describe('Phiếu khảo sát (Flow 7 — Novotel)', () => {
  it('5/4/4/4/3/4/5/4 → 4,10 Khuyến nghị, ▲0,25 so với 3,85', () => {
    const s = summarize(withScores([5, 4, 4, 4, 3, 4, 5, 4]), criteria, previous);
    expect(s).toEqual({
      score: 4.1,
      verdict: 'recommended',
      scored: 8,
      total: 8,
      left: 0,
      previousScore: 3.85,
      delta: 0.25,
    });
    expect(previousScoreOf(previous, 'breakfast')).toBe(4);
  });

  it('chưa chấm đủ → "Còn 1 tiêu chí chưa chấm"; điểm tạm tính trên tiêu chí đã chấm', () => {
    const s = summarize(withScores([5, 4, 4, 4, 3, 4, 5, null]), criteria, null);
    expect(s.left).toBe(1);
    expect(s.delta).toBeNull();
    expect(submitBlocker(s, null)).toBe('Còn 1 tiêu chí chưa chấm');
    expect(submitBlocker({ left: 0 }, null)).toBeNull();
    expect(summarize(emptyDraft(criteria, '2026-10-07'), criteria, null)).toMatchObject({
      score: null,
      verdict: null,
      scored: 0,
    });
  });

  it('phím 1–5 chấm, ←/→ đổi điểm trong khoảng', () => {
    expect(scoreFromKey('4')).toBe(4);
    expect(scoreFromKey('6')).toBeNull();
    expect(scoreFromKey('a')).toBeNull();
    expect(stepScore(null, 1)).toBe(1);
    expect(stepScore(5, 1)).toBe(5);
    expect(stepScore(3, -1)).toBe(2);
  });

  it('ngày khảo sát bắt buộc, không ở tương lai', () => {
    expect(surveyDateError('', '2026-10-07')).toBe('Chọn ngày khảo sát');
    expect(surveyDateError('2026-10-08', '2026-10-07')).toBe('Ngày khảo sát không ở tương lai');
    expect(surveyDateError('2026-10-07', '2026-10-07')).toBeNull();
  });

  it('nháp ↔ dữ liệu service (ghi chú rỗng bỏ đi)', () => {
    const d = withScores([5, 4, 4, 4, 3, 4, 5, 4]);
    d.notes.breakfast = ' Ít món Á ';
    const input = draftToInput(d, 'sup-novotel', criteria);
    expect(input.scores[4]).toEqual({
      criterionId: 'breakfast',
      score: 3,
      note: 'Ít món Á',
      criterionName: criteria[4].name,
      criterionDetail: criteria[4].detail,
      isCustom: criteria[4].isCustom,
    });
    expect(input.scores[0].note).toBeUndefined();
    expect(input.generalNote).toBeUndefined();
    const back = draftFromSurvey(
      { ...previous, scores: input.scores, generalNote: 'OK' } as Survey,
      criteria,
    );
    expect(back.scores.breakfast).toBe(3);
    expect(back.notes.breakfast).toBe('Ít món Á');
    expect(back.generalNote).toBe('OK');
  });
});
