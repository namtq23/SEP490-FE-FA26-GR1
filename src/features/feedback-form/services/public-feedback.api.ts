import { httpClient } from '@/lib/http-client';
import type { FeedbackQuestion } from '@/features/quotes/services/quotation-feedback.api';

/** Form feedback công khai của một đoàn (khách mở qua QR, không đăng nhập). */
export interface PublicFeedbackForm {
  tourName: string;
  startDate: string;
  endDate: string;
  /** false = đoàn đã hoàn tất / huỷ / chưa khởi hành → không nhận phản hồi. */
  open: boolean;
  questions: FeedbackQuestion[];
}

export type FeedbackLanguage = 'vi' | 'en' | 'zh';

export interface PublicFeedbackInput {
  language: FeedbackLanguage;
  name: string | null;
  nationality: string | null;
  ratings: Record<string, number>;
  recommend: number | null;
  best: string | null;
  improve: string | null;
  consent: boolean | null;
  /** Ô ẩn chống bot — người thật để trống. */
  website: string;
}

export const publicFeedbackApi = {
  form: (token: string) => httpClient.get<PublicFeedbackForm>(`/public/feedback/${token}`),
  submit: (token: string, input: PublicFeedbackInput) =>
    httpClient.post<{ ok: boolean }>(`/public/feedback/${token}`, input),
};
