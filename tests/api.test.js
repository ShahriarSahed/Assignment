import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { apiUrl, getJSON, getWithRetry } from '../src/api.js';

afterEach(() => {
    globalThis.fetch = undefined;
});

describe('apiUrl', () => {

    it('uses the selected customer 4 when no override is given', () => {
        const url = apiUrl('/items', { limit: 6 });
        assert.equal(url.searchParams.get('customer'), '4');
        assert.equal(url.searchParams.get('limit'), '6');
    });
    it('adds customer and pagination parameters without losing special characters', () => {
        const url = apiUrl('/items', { limit: 6, cursor: 'next page' }, 7);
        assert.equal(url.pathname, '/briefer/api/v1/items');
        assert.equal(url.searchParams.get('customer'), '7');
        assert.equal(url.searchParams.get('limit'), '6');
        assert.equal(url.searchParams.get('cursor'), 'next page');
    });

    it('rejects missing or invalid customer numbers instead of using another client', () => {
        assert.throws(() => apiUrl('/items', {}, null), /CUSTOMER_ID/);
        assert.throws(() => apiUrl('/items', {}, 0), /CUSTOMER_ID/);
        assert.throws(() => apiUrl('/items', {}, 11), /CUSTOMER_ID/);
    });
});

describe('getJSON', () => {
    it('throws an error with HTTP status and Retry-After metadata', async () => {
        globalThis.fetch = async () => ({
            ok: false,
            status: 429,
            headers: { get: (name) => name === 'Retry-After' ? '2' : null },
            json: async () => ({ error: 'Busy' })
        });

        await assert.rejects(getJSON('https://example.test/items'), (error) => {
            assert.equal(error.message, 'Busy');
            assert.equal(error.status, 429);
            assert.equal(error.retryAfter, 2);
            return true;
        });
    });
});

describe('getWithRetry', () => {
    it('waits the requested time and retries 429 responses until success', async () => {
        let calls = 0;
        const waits = [];
        globalThis.fetch = async () => {
            calls += 1;
            if (calls < 3) {
                return {
                    ok: false,
                    status: 429,
                    headers: { get: () => '1' },
                    json: async () => ({ error: 'Busy' })
                };
            }
            return { ok: true, json: async () => ({ items: [] }) };
        };

        const result = await getWithRetry('https://example.test/items', {
            onWait: (seconds) => waits.push(seconds),
            delay: async (milliseconds) => waits.push(milliseconds)
        });

        assert.deepEqual(result, { items: [] });
        assert.equal(calls, 3);
        assert.deepEqual(waits, [1, 1000, 1, 1000]);
    });

    it('does not retry non-429 errors', async () => {
        let calls = 0;
        globalThis.fetch = async () => {
            calls += 1;
            return {
                ok: false,
                status: 500,
                headers: { get: () => null },
                json: async () => ({ error: 'Server error' })
            };
        };

        await assert.rejects(
            getWithRetry('https://example.test/items', { delay: async () => {} }),
            /Server error/
        );
        assert.equal(calls, 1);
    });

    it('gives up after three attempts', async () => {
        let calls = 0;
        globalThis.fetch = async () => {
            calls += 1;
            return {
                ok: false,
                status: 429,
                headers: { get: () => '1' },
                json: async () => ({ error: 'Busy' })
            };
        };

        await assert.rejects(
            getWithRetry('https://example.test/items', { delay: async () => {} }),
            /Busy/
        );
        assert.equal(calls, 3);
    });
});
