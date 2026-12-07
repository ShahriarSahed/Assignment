import { ApiError } from './api.ts';

export const STALE_TIME = 60_000;

export function shouldRetry(failureCount: number, error: Error): boolean {
  return error instanceof ApiError
    && (error.status === 429 || (error.status >= 500 && error.status < 600))
    && failureCount < 3;
}

export function retryDelay(attempt: number, error: Error): number {
  return error instanceof ApiError && error.retryAfter !== null
    ? error.retryAfter * 1000
    : Math.min(1000 * 2 ** attempt, 30_000);
}
