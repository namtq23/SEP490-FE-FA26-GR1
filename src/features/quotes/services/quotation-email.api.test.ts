import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { getEmailPreview, listQuotationEmails, sendQuotationEmail } from './quotation-email.api';

afterEach(() => vi.restoreAllMocks());

describe('quotation email API (UC-Q09)', () => {
  it('calls the preview, send and history endpoints', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([]);
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({ id: 1 });
    await getEmailPreview(7, 'en');
    expect(get).toHaveBeenCalledWith('/quotations/7/email-preview', { language: 'en' });
    await listQuotationEmails('7');
    expect(get).toHaveBeenLastCalledWith('/quotations/7/emails');
    const body = { to: 'a@b.co', cc: [], language: 'vi' as const };
    await sendQuotationEmail(7, body);
    expect(post).toHaveBeenCalledWith('/quotations/7/emails', body);
  });
});
