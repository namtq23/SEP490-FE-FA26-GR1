import { httpClient } from '@/lib/http-client';
import type { AiQaService } from './ai-qa.types';

/** BE-AQA — hỏi đáp tài liệu. Không có mock: cần BE bật `AI_ENABLED` (như trợ lý tạo chuyến). */
export const aiQaService: AiQaService = {
  ask: (input) => httpClient.post('/ai/ask', input),
  rate: (messageId, body) => httpClient.post(`/ai/messages/${messageId}/rating`, body),
  openSource: (sourceType, sourceId, page) =>
    httpClient.get(`/ai/sources/${sourceType}/${sourceId}/open`, page ? { page } : undefined),
};
