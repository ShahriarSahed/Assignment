const API_BASE = 'https://vectorsigma.org/briefer/api/v1';
const CUSTOMER_ID = 4;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJSONWith429Retry(path) {
            const relativePath = String(path).startsWith('/') ? String(path).slice(1) : String(path);
    const url = new URL(relativePath, API_BASE + '/');
    url.searchParams.set('customer', String(CUSTOMER_ID));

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

const pageUrl = new URL('items', API_BASE + '/');
pageUrl.searchParams.set('customer', String(CUSTOMER_ID));
pageUrl.searchParams.set('limit', '6');

let page;
for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await fetch(pageUrl);
    if (response.status === 429 && attempt < 3) {
        const seconds = Number(response.headers.get('Retry-After')) || 3;
        console.log(`HTTP 429 from /items; retrying after ${seconds}s (attempt ${attempt}/3)`);
        await sleep(seconds * 1000);
        continue;
    }
    if (!response.ok) {
        throw new Error(`/items returned HTTP ${response.status} after ${attempt} attempt(s)`);
    }
    page = await response.json();
    break;
}

if (!page || !Array.isArray(page.items)) {
    throw new Error('/items did not return an object containing an items array');
}

console.log(`Live course API check passed for customer ${CUSTOMER_ID}.`);
console.log(`Customer: ${customer.company ?? 'name not supplied'} (${customer.type ?? 'type not supplied'}), ${customer.town ?? 'town not supplied'}`);
console.log(`Customer fields returned: ${Object.keys(customer).join(', ')}`);
console.log(`Items: total=${page.total ?? 'not supplied'}, first-page count=${page.items.length}, next-cursor=${page.next == null ? 'none' : 'available'}`);
console.log(`First-page item names: ${page.items.map((item) => item?.name ?? '(unnamed)').join(' | ')}`);
if (page.items[0] && typeof page.items[0] === 'object') {
    console.log(`First item fields: ${Object.keys(page.items[0]).join(', ')}`);
    console.log(`Example item values: price_from=${page.items[0].price_from ?? 'not supplied'}, duration_h=${page.items[0].duration_h ?? 'not supplied'}, includes=${Array.isArray(page.items[0].includes) ? page.items[0].includes.join('; ') : 'not supplied'}`);
}
