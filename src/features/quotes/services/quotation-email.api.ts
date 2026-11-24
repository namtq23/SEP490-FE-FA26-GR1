import { httpClient } from '@/lib/http-client';

/** UC-Q09: gửi báo giá qua email (BE: /quotations/:id/email-preview, /quotations/:id/emails). */

export type EmailLanguage = 'vi' | 'en';

export interface QuotationEmailPreview {
  /** Email của đối tác; null nếu đối tác chưa có email. */
  to: string | null;
  contactName: string | null;
  partnerName: string;
  subject: string;
  html: string;
  text: string;
  /** false: máy chủ chưa cấu hình SMTP, gửi sẽ bị từ chối. */
  smtpConfigured: boolean;
}

export interface QuotationEmailLog {
  id: number;
  quotationId: number;
  sentBy: number;
  sentByName: string;
  toEmail: string;
  ccEmails: string[];
  subject: string;
  language: EmailLanguage;
  message: string | null;
  /** true: lần gửi này cũng chuyển báo giá sang Đã gửi. */
  markedSent: boolean;
  sentAt: string;
}

export interface SendQuotationEmailInput {
  to: string;
  cc: string[];
  language: EmailLanguage;
  subject?: string;
  message?: string;
}

export const getEmailPreview = (id: string | number, language: EmailLanguage) =>
  httpClient.get<QuotationEmailPreview>(`/quotations/${id}/email-preview`, { language });

export const sendQuotationEmail = (id: string | number, input: SendQuotationEmailInput) =>
  httpClient.post<QuotationEmailLog>(`/quotations/${id}/emails`, input);

export const listQuotationEmails = (id: string | number) =>
  httpClient.get<QuotationEmailLog[]>(`/quotations/${id}/emails`);
