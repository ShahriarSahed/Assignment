import type { CustomerResponse, ItemsPage, ServiceItem } from './types.ts';
import { API_BASE, PAGE_SIZE } from './config.ts';

export class ApiError extends Error {
  status: number;
  retryAfter: number | null;
  constructor(status: number, retryAfter: number | null) {
    super(`HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

// Retry-After may contain seconds (including zero) or an HTTP date.
export function retryAfterSeconds(value: string | null, now = Date.now()): number | null {
  if (!value?.trim()) return null;
  if (/^\d+$/.test(value.trim())) {
    const seconds = Number(value);
    return Number.isFinite(seconds) ? seconds : null;
  }
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, (date - now) / 1000) : null;
}

function endpoint(path: string, customerId: number, params: Record<string, string | number | null> = {}): URL {
  if (!Number.isInteger(customerId) || customerId < 1) throw new Error('A valid course customer number is required.');
  const url = new URL(path, `${API_BASE}/`);
  url.searchParams.set('customer', String(customerId));
  for (const [key, value] of Object.entries(params)) {
    if (value !== null) url.searchParams.set(key, String(value));
  }
  return url;
}

async function getJSON<T>(url: URL, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new ApiError(response.status, retryAfterSeconds(response.headers.get('Retry-After')));
  return response.json() as Promise<T>;
}

export function fetchItems(customerId: number, cursor: string | null, signal: AbortSignal): Promise<ItemsPage> {
  return getJSON<ItemsPage>(endpoint('items', customerId, { limit: PAGE_SIZE, cursor }), signal);
}

// The workshop has a small list. Cache the complete list so direct links and search
// can reach every service, not just the first cursor page.
export async function fetchAllItems(customerId: number, signal: AbortSignal): Promise<ServiceItem[]> {
  const items: ServiceItem[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  do {
    const page = await fetchItems(customerId, cursor, signal);
    if (!Array.isArray(page.items)) throw new Error('Unexpected services list.');
    items.push(...page.items.filter((item) => item && typeof item === 'object'));
    cursor = page.next == null || page.next === '' ? null : String(page.next);
    if (cursor !== null) {
      if (seen.has(cursor)) throw new Error('Repeated API pagination cursor.');
      seen.add(cursor);
    }
  } while (cursor !== null);
  return items;
}

export function fetchCustomer(customerId: number, signal: AbortSignal): Promise<CustomerResponse> {
  return getJSON<CustomerResponse>(endpoint('customer', customerId), signal);
}
