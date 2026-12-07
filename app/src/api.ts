import type { CustomerResponse, ItemsPage } from './types';

const API_BASE = 'https://vectorsigma.org/briefer/api/v1';
export const CUSTOMER_ID = 4;
export const PAGE_SIZE = 6;

function endpoint(path: string, params: Record<string, string | number | null> = {}): URL {
  const url = new URL(path.replace(/^\\/+/, ''), `${API_BASE}/`);
  url.searchParams.set('customer', String(CUSTOMER_ID));
  for (const [key, value] of Object.entries(params)) {
    if (value !== null) url.searchParams.set(key, String(value));
  }
  return url;
}

async function getJSON<T>(url: URL): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`) as Error & { status: number; retryAfter: number };
    error.status = response.status;
    const header = Number(response.headers.get('Retry-After'));
    error.retryAfter = Number.isFinite(header) && header > 0 ? header : 3;
    throw error;
  }
  return response.json() as Promise<T>;
}

async function getWithRetry<T>(url: URL, onWait: (seconds: number) => void): Promise<T> {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await getJSON<T>(url);
    } catch (caught) {
      const error = caught as Error & { status?: number; retryAfter?: number };
      if (error.status !== 429 || attempt === 3) throw error;
      const seconds = error.retryAfter ?? 3;
      onWait(seconds);
      await new Promise((resolve) => window.setTimeout(resolve, seconds * 1000));
    }
  }
  throw new Error('The request could not be completed.');
}

export function fetchItems(cursor: string | null, onWait: (seconds: number) => void): Promise<ItemsPage> {
  return getWithRetry<ItemsPage>(endpoint('/items', { limit: PAGE_SIZE, cursor }), onWait);
}

export function fetchCustomer(onWait: (seconds: number) => void): Promise<CustomerResponse> {
  return getWithRetry<CustomerResponse>(endpoint('/customer'), onWait);
}