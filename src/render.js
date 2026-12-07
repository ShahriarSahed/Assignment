import { categoryLabel, displayValue, formatDurationHours, formatIncludes, formatPrice, normaliseCategory } from './format.js';

function firstText(...values) {
    for (const value of values) {
        const text = displayValue(value);
        if (text) return text;
    }
    return '';
}

function imageAddress(value) {
    const raw = typeof value === 'string'
        ? value
        : value && typeof value === 'object'
            ? firstText(value.url, value.src, value.href)
            : '';
    if (!raw) return '';

    try {
        const url = new URL(raw, document.baseURI);
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch {
        return '';
    }
}

/** Render API records with DOM nodes and textContent, never with innerHTML. */
export function makeServiceCard(item = {}) {
    const card = document.createElement('article');
    card.className = 'service-card';
    card.dataset.category = normaliseCategory(item);

    const name = firstText(item.name, item.title, item.service_name, item.label)
        || 'Service details';
    const title = document.createElement('h3');
    title.textContent = name;
    card.append(title);

    const description = firstText(item.description, item.details, item.summary, item.content);
    if (description) {
        const paragraph = document.createElement('p');
        paragraph.textContent = description;
        card.append(paragraph);
    }

    const extraDetails = [];
    const rawPrice = item.price_from ?? item.price;
    const price = formatPrice(rawPrice);
    const duration = item.duration_h !== null && item.duration_h !== undefined
        ? formatDurationHours(item.duration_h)
        : firstText(item.duration, item.estimated_time, item.time_required);
    const includes = formatIncludes(item.includes);

    if (price) {
        extraDetails.push(item.price_from !== null && item.price_from !== undefined
            ? `Price from: ${price}`
            : `Price: ${price}`);
    }
    if (duration) extraDetails.push(`Estimated time: ${duration}`);
    if (includes) extraDetails.push(`Includes: ${includes}`);

    if (extraDetails.length) {
        const details = document.createElement('p');
        details.className = 'service-card__details';
        details.textContent = extraDetails.join(' · ');
        card.append(details);
    }

    const category = document.createElement('p');
    category.className = 'service-category';
    category.textContent = categoryLabel(card.dataset.category);
    card.append(category);

    const imageSrc = imageAddress(item.image ?? item.image_url ?? item.photo);
    if (imageSrc) {
        const image = document.createElement('img');
        image.className = 'service-card__image';
        image.alt = name;
        image.loading = 'lazy';
        image.addEventListener('error', () => image.remove(), { once: true });
        image.src = imageSrc;
        card.prepend(image);
    }

    return card;
}

function formatHourEntry(entry) {
    if (typeof entry === 'string') return entry.trim();
    if (!entry || typeof entry !== 'object') return '';

    const days = firstText(entry.days, entry.day, entry.label);
    const open = firstText(entry.open, entry.opens, entry.opening);
    const close = firstText(entry.close, entry.closes, entry.closing);
    const note = firstText(entry.note, entry.closed, entry.description);

    if (days && open && close) return `${days} ${open}–${close}`;
    if (days && note) return `${days}: ${note}`;
    return firstText(entry.text, entry.name);
}

function makeHours(hours) {
    if (Array.isArray(hours)) return hours.map(formatHourEntry).filter(Boolean);
    if (hours && typeof hours === 'object') {
        return Object.entries(hours)
            .map(([day, value]) => {
                const detail = formatHourEntry(value);
                return detail || (displayValue(value) ? `${day}: ${displayValue(value)}` : '');
            })
            .filter(Boolean);
    }
    return [];
}

/** Fill workshop details and hours only with values returned by /customer. */
export function renderCustomerDetails(customer, elements) {
    const data = customer?.customer && typeof customer.customer === 'object'
        ? customer.customer
        : customer || {};
    const contact = data.contact && typeof data.contact === 'object' ? data.contact : {};
    const contactPerson = typeof data.contact === 'string'
        ? data.contact
        : firstText(contact.name, contact.person, data.contact_name);

    elements.name.textContent = firstText(data.company, data.name, data.business_name, data.title);

    const fields = [
        ['Address', firstText(data.address, data.street_address, data.location)],
        ['Town', firstText(data.town, data.city)],
        ['Contact person', contactPerson],
        ['Phone', firstText(data.phone, data.telephone, contact.phone)],
        ['Email', firstText(data.email, contact.email)],
        ['Website', firstText(data.website, data.url)]
    ];

    elements.details.replaceChildren();
    let detailCount = 0;
    for (const [label, value] of fields) {
        if (!value) continue;
        const term = document.createElement('dt');
        term.textContent = label;
        const description = document.createElement('dd');
        description.textContent = value;
        elements.details.append(term, description);
        detailCount += 1;
    }

    const hours = makeHours(data.hours ?? data.opening_hours ?? data.openingHours);
    elements.hours.replaceChildren();
    for (const value of hours) {
        const item = document.createElement('li');
        item.textContent = value;
        elements.hours.append(item);
    }

    return { detailCount, hoursCount: hours.length };
}
