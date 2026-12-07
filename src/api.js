import { API_BASE, CUSTOMER_ID } from './config.js';

/** Build a course API URL and keep query parameter values safely encoded. */
export function apiUrl(path, params = {}, customerId = CUSTOMER_ID) {
    const id = Number(customerId);
    if (!Number.isInteger(id) || id < 1 || id > 10) {
        throw new Error('Set CUSTOMER_ID in src/config.js to the customer number (1-10) from your assignment brief.');
    }

    const cleanPath = String(path).replace(/^\/+/, '');
    const url = new URL(cleanPath, `${API_BASE}/`);
    url.searchParams.set('customer', String(id));

    for (const [name, value] of Object.entries(params)) {
        if (value !== null && value !== undefined && value !== '') {
            url.searchParams.set(name, String(value));
        }
    }

    return url;
}

export const wait = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds));

/** Fetch JSON and turn non-2xx responses into errors with status and retry metadata. */
export async function getJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
        let body = {};
        try {
            body = await response.json();
        } catch {
            // Some error responses have no JSON body.
        }

        const error = new Error(
            body && typeof body.error === 'string'
                ? body.error
                : `HTTP ${response.status}`
        );
        error.status = response.status;

        const retryAfter = Number(response.headers?.get?.('Retry-After'));
        error.retryAfter = Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter
            : 3;
        throw error;
    }

    return response.json();
}

/** Retry only 429 responses, respecting Retry-After, for at most three tries. */
export async function getWithRetry(
    url,
    { tries = 3, onWait = () => {}, delay = wait } = {}
) {
    const maxAttempts = Math.max(1, Math.floor(Number(tries) || 1));

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
            return await getJSON(url);
        } catch (error) {
            if (error.status !== 429 || attempt === maxAttempts) {
                throw error;
            }

            const seconds = Number(error.retryAfter) > 0
                ? Number(error.retryAfter)
                : 3;
            onWait(seconds, attempt);
            await delay(seconds * 1000);
        }
    }

    throw new Error('The request could not be completed.');
}
