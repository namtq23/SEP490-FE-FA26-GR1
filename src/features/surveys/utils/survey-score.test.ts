import { describe, expect, it } from 'vitest';
import type { SurveyCriterion, SurveyScore, SurveyScoreValue } from '../services/survey.types';
import { scoreDelta, unscoredCount, verdictOf, weightedScore, weightsValid } from './survey-score';

const criteria: SurveyCriterion[] = [
  ['location', 15],
  ['room', 20],
  ['clean', 15],
  ['service', 15],
  ['breakfast', 10],
  ['facility', 10],
  ['safety', 5],
  ['value', 10],
].map(([id, weight], i) => ({
  id: id as string,
  code: id as string,
  name: id as string,
  weight: weight as number,
  sortOrder: i,
}));

const scores = (values: (SurveyScoreValue | null)[]): SurveyScore[] =>
  criteria.map((c, i) => ({ criterionId: c.id, score: values[i] }));

describe('Điểm khảo sát khách sạn', () => {
  it('trọng số tổng 100', () => expect(weightsValid(criteria)).toBe(true));

  it('trung bình có trọng số, 2 số lẻ', () => {
    // 5×15 + 4×20 + 4×15 + 4×15 + 3×10 + 4×10 + 5×5 + 4×10 = 410 → 4,10
    expect(weightedScore(scores([5, 4, 4, 4, 3, 4, 5, 4]), criteria)).toBe(4.1);
  });

  it('kết luận theo ngưỡng ≥4 / 3–3,99 / <3', () => {
    expect(verdictOf(4)).toBe('recommended');
    expect(verdictOf(3.99)).toBe('conditional');
    expect(verdictOf(3)).toBe('conditional');
    expect(verdictOf(2.99)).toBe('not_recommended');
  });

  it('đếm tiêu chí chưa chấm và chênh lệch so với lần trước', () => {
    expect(unscoredCount(scores([5, 4, 4, 4, 3, 4, 5, null]), criteria)).toBe(1);
    expect(scoreDelta(4.1, 3.85)).toBe(0.25);
    expect(scoreDelta(4.1, undefined)).toBeNull();
  });
});
