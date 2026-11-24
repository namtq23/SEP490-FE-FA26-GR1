import type { EmailLanguage, SendQuotationEmailInput } from '../services/quotation-email.api';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface EmailDraft {
  to: string;
  cc: string;
  language: EmailLanguage;
  message: string;
}

export const emptyEmailDraft: EmailDraft = { to: '', cc: '', language: 'vi', message: '' };

/** CC gõ cách nhau bởi dấu phẩy, chấm phẩy hoặc khoảng trắng. */
const splitCc = (cc: string) =>
  cc
    .split(/[,;\s]+/)
    .map((c) => c.trim())
    .filter(Boolean);

/** Lỗi đầu tiên của bản nháp email, hoặc null nếu gửi được. */
export function emailDraftError(draft: EmailDraft): string | null {
  if (!EMAIL.test(draft.to.trim())) return 'Nhập email người nhận hợp lệ.';
  const bad = splitCc(draft.cc).find((c) => !EMAIL.test(c));
  if (bad) return `Email CC không hợp lệ: ${bad}`;
  return null;
}

export function toEmailInput(draft: EmailDraft): SendQuotationEmailInput {
  return {
    to: draft.to.trim(),
    cc: splitCc(draft.cc),
    language: draft.language,
    message: draft.message.trim() || undefined,
  };
}
