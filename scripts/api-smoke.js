const API_BASE = 'https://vectorsigma.org/briefer/api/v1';
const CUSTOMER_ID = 4;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJSONWith429Retry(path, params = {}) {
    const relativePath = String(path).startsWith('/')
        ? String(path).slice(1)
        : String(path);
    const url = new URL(relativePath, API_BASE + '/');
    url.searchParams.set('customer', String(CUSTOMER_ID));

    for (const [name, value] of Object.entries(params)) {
        if (value !== null && value !== undefined && value !== '') {
            url.searchParams.set(name, String(value));
        }
    }

    for (let attempt = 1; attempt <= 3; attempt += 1) {
        const response = await fetch(url);
        if (response.status === 429 && attempt < 3) {
            const seconds = Number(response.headers.get('Retry-After')) || 3;
            console.log(`HTTP 429 from ${path}; retrying after ${seconds}s (attempt ${attempt}/3)`);
            await sleep(seconds * 1000);
            continue;
        }
        if (!response.ok) {
            throw new Error(`${path} returned HTTP ${response.status} after ${attempt} attempt(s)`);
        }
        return response.json();
    }

    throw new Error(`${path} did not succeed after three attempts`);
}

const customer = await getJSONWith429Retry('/customer');
if (!customer || typeof customer !== 'object' || Array.isArray(customer)) {
    throw new Error('/customer did not return a JSON object');
}

const firstPage = await getJSONWith429Retry('/items', { limit: 6 });
if (!firstPage || !Array.isArray(firstPage.items)) {
    throw new Error('/items did not return an object containing an items array');
}

let secondPage = null;
if (firstPage.next !== null && firstPage.next !== undefined) {
    secondPage = await getJSONWith429Retry('/items', {
        limit: 6,
        cursor: firstPage.next
    });
    if (!secondPage || !Array.isArray(secondPage.items)) {
        throw new Error('/items next page did not return an items array');
    }
}

console.log(`Live course API check passed for customer ${CUSTOMER_ID}.`);
console.log(`Customer: ${customer.company ?? 'name not supplied'} (${customer.type ?? 'type not supplied'}), ${customer.town ?? 'town not supplied'}`);
console.log(`Customer fields returned: ${Object.keys(customer).join(', ')}`);
console.log(`Contact fields: ${customer.contact && typeof customer.contact === 'object' ? Object.keys(customer.contact).join(', ') : 'not an object'}`);
console.log(`Opening-hour entries: ${Array.isArray(customer.hours) ? customer.hours.length : 'not an array'}`);
console.log(`Items: total=${firstPage.total ?? 'not supplied'}, first-page count=${firstPage.items.length}, next-cursor=${firstPage.next == null ? 'none' : 'available'}`);
console.log(`First-page item names: ${firstPage.items.map((item) => item?.name ?? '(unnamed)').join(' | ')}`);
if (firstPage.items[0] && typeof firstPage.items[0] === 'object') {
    console.log(`First item fields: ${Object.keys(firstPage.items[0]).join(', ')}`);
    console.log(`Example item values: price_from=${firstPage.items[0].price_from ?? 'not supplied'}, duration_h=${firstPage.items[0].duration_h ?? 'not supplied'}, includes=${Array.isArray(firstPage.items[0].includes) ? firstPage.items[0].includes.join('; ') : 'not supplied'}`);
}
if (secondPage) {
    console.log(`Next page count=${secondPage.items.length}, final cursor=${secondPage.next == null ? 'none' : 'available'}`);
    console.log(`Second-page item names: ${secondPage.items.map((item) => item?.name ?? '(unnamed)').join(' | ')}`);
}
