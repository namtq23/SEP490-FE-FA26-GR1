import type { FeedbackLanguage, PublicFeedbackInput } from '../services/public-feedback.api';

/** Link form công khai của đoàn (dùng cho nút sao chép và mã QR). */
export const feedbackFormUrl = (token: string, origin = window.location.origin) => `${origin}/f/${token}`;

/** Ngôn ngữ mặc định theo trình duyệt của khách: zh-* → 中文, vi-* → Tiếng Việt, còn lại English. */
export function detectLanguage(languages: readonly string[]): FeedbackLanguage {
  for (const l of languages) {
    const code = l.toLowerCase();
    if (code.startsWith('zh')) return 'zh';
    if (code.startsWith('vi')) return 'vi';
    if (code.startsWith('en')) return 'en';
  }
  return 'en';
}

export interface FeedbackDraft {
  name: string;
  nationality: string;
  ratings: Record<string, number>;
  recommend: number | null;
  best: string;
  improve: string;
  consent: boolean;
  website: string;
}

export const emptyDraft = (): FeedbackDraft => ({
  name: '',
  nationality: '',
  ratings: {},
  recommend: null,
  best: '',
  improve: '',
  consent: false,
  website: '',
});

/** Có ít nhất một câu trả lời (điểm, giới thiệu hoặc nhận xét) thì mới cho gửi. */
export const hasAnswer = (d: FeedbackDraft) =>
  Object.keys(d.ratings).length > 0 || d.recommend !== null || !!d.best.trim() || !!d.improve.trim();

const orNull = (v: string) => v.trim() || null;

export const toInput = (d: FeedbackDraft, language: FeedbackLanguage): PublicFeedbackInput => ({
  language,
  name: orNull(d.name),
  nationality: orNull(d.nationality),
  ratings: d.ratings,
  recommend: d.recommend,
  best: orNull(d.best),
  improve: orNull(d.improve),
  consent: d.consent || null,
  website: d.website,
});

/** Trình duyệt nhớ đã gửi để hiện lời cảm ơn khi khách mở lại link (vẫn cho gửi thêm cho người khác). */
export const sentKey = (token: string) => `bbk-feedback-sent:${token}`;
