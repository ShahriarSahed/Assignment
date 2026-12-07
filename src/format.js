const CATEGORY_LABELS = Object.freeze({
    maintenance: 'Maintenance',
    repairs: 'Repairs',
    tyres: 'Tyres',
    vehicles: 'Vans and farm vehicles',
    other: 'Other services'
});

function categoryFromText(value) {
    const text = typeof value === 'string' ? value.toLocaleLowerCase() : '';
    if (!text) return null;
    if (/tyre|tire/.test(text)) return 'tyres';
    if (/brake|repair|fix|fault/.test(text)) return 'repairs';
    if (/maintenance|service|servicing|inspection/.test(text)) return 'maintenance';
    if (/\bvan\b|\bfarm\b|\btractor\b|\bvehicles?\b/.test(text)) return 'vehicles';
    return null;
}

/** Prefer an explicit API category; otherwise infer from the service name and text. */
export function normaliseCategory(item = {}) {
    const explicitCategory = item.category?.name
        ?? item.category?.title
        ?? item.category?.label
        ?? item.category?.slug
        ?? item.category_name
        ?? item.type
        ?? item.group
        ?? item.service_type
        ?? (typeof item.category === 'string' ? item.category : '');

    const explicitMatch = categoryFromText(explicitCategory);
    if (explicitMatch) return explicitMatch;

    const nameText = [item.name, item.title, item.service_name, item.label]
        .filter((value) => typeof value === 'string')
        .join(' ');
    const nameMatch = categoryFromText(nameText);
    if (nameMatch) return nameMatch;

    const allText = [
        item.description,
        item.details,
        item.summary
    ].filter((value) => typeof value === 'string').join(' ');
    return categoryFromText(allText) || 'other';
}

export function categoryLabel(category) {
    return CATEGORY_LABELS[category] || CATEGORY_LABELS.other;
}

export function serviceStatusText({ shown, total }) {
    if (total === 0) return 'No services are available right now.';
    if (shown === 0) {
        return 'No services match your search or selected category. Try another word or filter.';
    }
    return 'Showing ' + shown + ' of ' + total + ' services.';
}

export function displayValue(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return '';
}


const euro = new Intl.NumberFormat('en-FI', {
    style: 'currency',
    currency: 'EUR'
});

/** Format a price, keeping zero as a valid price rather than treating it as missing. */
export function formatPrice(price) {
    if (price === null || price === undefined || price === '') return '';
    const numericPrice = typeof price === 'number' ? price : Number(price);
    return Number.isFinite(numericPrice) ? euro.format(numericPrice) : displayValue(price);
}

/** Course API duration_h values are measured in hours. */
export function formatDurationHours(hours) {
    const value = displayValue(hours);
    return value ? value + ' h' : '';
}

/** Format the API's includes list without exposing null or undefined values. */
export function formatIncludes(includes) {
    const values = Array.isArray(includes)
        ? includes.map((value) => {
            if (value && typeof value === 'object') {
                return displayValue(value.name ?? value.label ?? value.title);
            }
            return displayValue(value);
        }).filter(Boolean)
        : [displayValue(includes)].filter(Boolean);
    return values.join(', ');
}
