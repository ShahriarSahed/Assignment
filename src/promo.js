import { apiUrl } from './api.js';
import { CUSTOMER_ID } from './config.js';

// One key per customer and campaign ID; changing the campaign starts hidden.
export function promoStorageKey(id, customerId = CUSTOMER_ID) {
    return `hakola-promo:${customerId}:${id}`;
}

export function validPromo(value) {
    return value !== null && typeof value === 'object'
        && typeof value.id === 'string' && value.id.trim().length > 0
        && typeof value.text === 'string'
        && typeof value.code === 'string' && value.code.length > 0;
}

export function renderPromo(section, campaign, storage) {
    const doc = section.ownerDocument;
    const key = promoStorageKey(campaign.id);
    section.replaceChildren();
    section.dataset.id = campaign.id;
    section.dataset.revealed = 'false';

    if (typeof campaign.title === 'string' && campaign.title.trim()) {
        const heading = doc.createElement('h2');
        heading.textContent = campaign.title;
        section.append(heading);
    }

    const message = doc.createElement('p');
    message.className = 'promo-text';
    message.textContent = campaign.text;
    section.append(message);

    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = 'Show campaign code';

    function reveal() {
        const code = doc.createElement('p');
        code.className = 'promo-code';
        code.setAttribute('role', 'status');
        code.textContent = campaign.code;
        section.dataset.revealed = 'true';
        button.remove();
        section.append(code);
        try {
            storage?.setItem(key, 'true');
        } catch {
            // If storage is blocked, the code still works for this visit.
        }
    }

    let remembered = false;
    try {
        remembered = storage?.getItem(key) === 'true';
    } catch {
        // Treat unavailable storage as an unrevealed campaign.
    }
    if (remembered) {
        reveal();
    } else {
        button.addEventListener('click', reveal, { once: true });
        section.append(button);
    }
    section.hidden = false;
}

export async function loadPromo(section, { fetcher = globalThis.fetch, storage } = {}) {
    if (!section) return false;
    try {
        const response = await fetcher(apiUrl('promo'));
        if (!response.ok) return false;
        const campaign = await response.json();
        if (!validPromo(campaign)) return false;
        renderPromo(section, campaign, storage);
        return true;
    } catch {
        // A failed request or invalid response must not affect the rest of the homepage.
        return false;
    }
}

if (typeof document !== 'undefined') {
    const section = document.getElementById('promo');
    if (section) {
        let storage;
        try {
            storage = window.localStorage;
        } catch {
            // Some browsers block storage.
        }
        void loadPromo(section, { storage });
    }
}
