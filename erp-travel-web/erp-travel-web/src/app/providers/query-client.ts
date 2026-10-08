import { QueryClient } from '@tanstack/react-query';
import { MockError } from '@/mocks/mock-utils';
import { HttpError } from '@/lib/http-client';

/** Lỗi nghiệp vụ (mock 4xx) không thử lại; lỗi mạng thử lại 1 lần. */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof MockError) return false;
  if (error instanceof HttpError && error.status < 500) return false;
  return failureCount < 1;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: shouldRetry },
      mutations: { retry: false },
    },
  });
}
