import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import {
  getEmailPreview,
  listQuotationEmails,
  sendQuotationEmail,
  type EmailLanguage,
  type SendQuotationEmailInput,
} from '../services/quotation-email.api';
import { quoteKeys } from './use-quotes';

const emailKeys = {
  preview: (id: string, language: EmailLanguage) => ['quotation-emails', id, 'preview', language] as const,
  history: (id: string) => ['quotation-emails', id, 'history'] as const,
};

/** UC-Q09: xem trước email + người nhận mặc định (email đối tác). */
export function useEmailPreview(id: string, language: EmailLanguage, enabled = true) {
  return useQuery({
    queryKey: emailKeys.preview(id, language),
    queryFn: () => getEmailPreview(id, language),
    enabled,
    staleTime: 0,
  });
}

export function useQuotationEmails(id: string, enabled = true) {
  return useQuery({ queryKey: emailKeys.history(id), queryFn: () => listQuotationEmails(id), enabled });
}

/** Gửi email; lần đầu cũng chuyển báo giá sang Đã gửi nên làm mới chi tiết, danh sách, phiên bản. */
export function useSendQuotationEmail(id: string) {
  return useServiceMutation((input: SendQuotationEmailInput) => sendQuotationEmail(id, input), {
    invalidate: [
      quoteKeys.all,
      ['quotation-pricing', id],
      ['quotation-versions'],
      ['quotation-emails', id],
      ['dashboard'],
      ['reports'],
    ],
    successMessage: (log) => `Đã gửi email cho ${log.toEmail}`,
  });
}
