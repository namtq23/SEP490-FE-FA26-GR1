import { describe, expect, it } from 'vitest';
import { detectLanguage, emptyDraft, feedbackFormUrl, hasAnswer, toInput } from './feedback-form';

describe('feedback form utils', () => {
  it('builds the public link from the token', () =>
    expect(feedbackFormUrl('abc', 'https://bbk.vn')).toBe('https://bbk.vn/f/abc'));

  it('picks the language from the browser', () => {
    expect(detectLanguage(['zh-CN', 'en'])).toBe('zh');
    expect(detectLanguage(['vi-VN'])).toBe('vi');
    expect(detectLanguage(['ko-KR', 'en-US'])).toBe('en');
    expect(detectLanguage(['fr-FR'])).toBe('en');
  });

  it('requires at least one answer', () => {
    expect(hasAnswer(emptyDraft())).toBe(false);
    expect(hasAnswer({ ...emptyDraft(), ratings: { GUIDE: 5 } })).toBe(true);
    expect(hasAnswer({ ...emptyDraft(), recommend: 0 })).toBe(true);
    expect(hasAnswer({ ...emptyDraft(), best: '  ' })).toBe(false);
  });

  it('trims text and sends empty answers as null', () => {
    const input = toInput({ ...emptyDraft(), name: '  Kim  ', ratings: { OVERALL: 4 } }, 'en');
    expect(input).toEqual({
      language: 'en',
      name: 'Kim',
      nationality: null,
      ratings: { OVERALL: 4 },
      recommend: null,
      best: null,
      improve: null,
      consent: null,
      website: '',
    });
  });
});
