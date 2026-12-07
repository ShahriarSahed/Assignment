import type { CustomerResponse, ItemsPage } from './types';
import { API_BASE, PAGE_SIZE } from './config';

type HttpError = Error & {
  status: number;
  retryAfter: number;
};

function endpoint(
  path: string,
  customerId: number,
  params: Record<string, string | number | null> = {}
): URL {
  if (!Number.isInteger(customerId) || customerId < 1) {
    throw new Error('A valid course customer number is required.');
  }

  const url = new URL(path.replace(/^\\/+/, ''), `${API_BASE}/`);
  url.searchParams.set('customer', String(customerId));

  for (const [key, value] of Object.entries(params)) {
    if (value !== null) url.searchParams.set(key, String(value));
  }

  return url;
}

function retryAfterSeconds(value: string | null): number {
  if (!value) return 3;

  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);

  const date = Date.parse(value);
  if (Number.isNaN(date)) return 3;
  return Math.max(0, (date - Date.now()) / 1000);
}

async function getJSON<T>(url: URL, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`) as HttpError;
    error.status = response.status;
    error.retryAfter = retryAfterSeconds(response.headers.get('Retry-After'));
    throw error;
  }

  return response.json() as Promise<T>;
}

function waitForRetry(seconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('The request was cancelled.', 'AbortError'));
      return;
    }

    let timer: number | undefined;
    const onAbort = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      reject(new DOMException('The request was cancelled.', 'AbortError'));
    };

    timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, seconds * 1000);

    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function getWithRetry<T>(
  url: URL,
  onWait: (seconds: number) => void,
  signal: AbortSignal
): Promise<T> {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await getJSON<T>(url, signal);
    } catch (caught) {
      const error = caught as Partial<HttpError>;
      if (signal.aborted || error.name === 'AbortError') throw caught;
      if (error.status !== 429 || attempt === 3) throw caught;

      const seconds = error.retryAfter ?? 3;
      onWait(seconds);
      await waitForRetry(seconds, signal);
    }
  }

  throw new Error('The request could not be completed.');
}

export function fetchItems(
  customerId: number,
  cursor: string | null,
  onWait: (seconds: number) => void,
  signal: AbortSignal
): Promise<ItemsPage> {
  return getWithRetry<ItemsPage>(
    endpoint('/items', customerId, { limit: PAGE_SIZE, cursor }),
    onWait,
    signal
  );
}

export function fetchCustomer(
  customerId: number,
  onWait: (seconds: number) => void,
  signal: AbortSignal
): Promise<CustomerResponse> {
  return getWithRetry<CustomerResponse>(
    endpoint('/customer', customerId),
    onWait,
    signal
  );
}
