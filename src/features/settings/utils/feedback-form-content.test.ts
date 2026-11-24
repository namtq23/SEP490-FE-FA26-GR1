import { describe, expect, it } from 'vitest';
import type { FeedbackQuestion } from '@/features/quotes/services/quotation-feedback.api';
import { buildGoogleFormScript, buildWenjuanxingText } from './feedback-form-content';

const q = (code: string, kind: 'rating' | 'field', title = `[${code}] ${code}`): FeedbackQuestion => ({
  code,
  kind,
  label: { vi: code, en: code, zh: code },
  title,
});

const QUESTIONS = [
  q('TOUR_CODE', 'field'),
  q('NAME', 'field'),
  q('GUIDE', 'rating', '[GUIDE] Hướng dẫn viên / Tour guide / 导游 "x"'),
  q('RECOMMEND', 'field'),
  q('BEST', 'field'),
  q('CONSENT', 'field'),
];

describe('buildGoogleFormScript (UC-D04)', () => {
  const script = buildGoogleFormScript(QUESTIONS);

  it('creates one form item per question with the right item type', () => {
    expect(script).toContain('var tourItem = form.addTextItem().setTitle("[TOUR_CODE] TOUR_CODE").setRequired(true);');
    expect(script).toContain('form.addScaleItem().setTitle("[GUIDE] Hướng dẫn viên / Tour guide / 导游 \\"x\\"").setBounds(1, 5);');
    expect(script).toContain('form.addScaleItem().setTitle("[RECOMMEND] RECOMMEND").setBounds(0, 10);');
    expect(script).toContain('form.addParagraphTextItem().setTitle("[BEST] BEST");');
    expect(script).toContain('setChoiceValues(["Có / Yes / 是", "Không / No / 否"])');
  });

  it('never requires a Google login and logs the MATOUR prefilled link', () => {
    expect(script).toContain('form.setLimitOneResponsePerUser(false);');
    expect(script).toContain("tourItem.createResponse('MATOUR')");
    expect(script).toContain('toPrefilledUrl()');
  });
});

describe('buildWenjuanxingText (UC-D04)', () => {
  it('numbers each question with its 问卷星 question type', () => {
    const text = buildWenjuanxingText(QUESTIONS);
    expect(text).toContain('1. [TOUR_CODE] TOUR_CODE\n   → 填空 (必填)');
    expect(text).toContain('→ 量表题 1–5');
    expect(text).toContain('→ 量表题 0–10');
    expect(text).toContain('→ 单选: Có / Yes / 是 | Không / No / 否');
  });
});
