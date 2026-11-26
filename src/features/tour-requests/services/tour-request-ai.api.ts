import { httpClient } from '@/lib/http-client';
import type { TourRequestAiService } from './tour-request-ai.types';

/** BE-AIR — trợ lý tạo chuyến. Không có mock: cần BE bật `AI_ENABLED`. */
export const tourRequestAiService: TourRequestAiService = {
  parse: (input) => httpClient.post('/ai/tour-requests/parse', input),
  documentToMarkdown: (input) => httpClient.post('/ai/documents/to-markdown', input),
  suggest: (requestId, body = {}) => httpClient.post(`/tour-requests/${requestId}/ai/suggestions`, body),
  saved: (requestId) => httpClient.get(`/tour-requests/${requestId}/ai/suggestions`),
  accept: (requestId, tourId) =>
    httpClient.post(`/tour-requests/${requestId}/ai/suggestions/${tourId}/accept`, {}),
};
