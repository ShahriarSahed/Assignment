import { QueryClient } from '@tanstack/react-query';
import { retryDelay, shouldRetry, STALE_TIME } from './queryPolicy.ts';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: STALE_TIME, retry: shouldRetry, retryDelay },
    },
  });
}
