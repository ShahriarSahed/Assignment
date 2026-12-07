const CATEGORY_LABELS = Object.freeze({
    maintenance: 'Maintenance',
    repairs: 'Repairs',
    tyres: 'Tyres',
    vehicles: 'Vans and farm vehicles',
    other: 'Other services'
});

/** Map item categories/keywords to the E3 filter groups. */
export function normaliseCategory(item = {}) {
    const rawCategory = item.category?.name
        ?? item.category?.title
        ?? item.category?.label
        ?? item.category?.slug
        ?? item.category
        ?? item.category_name
        ?? item.type
        ?? item.group
        ?? item.service_type;

    const searchableText = [
        typeof rawCategory === 'string' ? rawCategory : '',
        item.name,
        item.title,
        item.description,
        item.details,
        item.summary
    ].filter((value) => typeof value === 'string')
        .join(' ')
        .toLocaleLowerCase();

    if (/tyre|tire/.test(searchableText)) return 'tyres';
    if (/\bvan\b|\bfarm\b|\btractor\b|\bvehicles\b/.test(searchableText)) return 'vehicles';
    if (/brake|repair|fix|fault/.test(searchableText)) return 'repairs';
    if (/maintenance|service|servicing|inspection/.test(searchableText)) return 'maintenance';
    return 'other';
}

export function categoryLabel(category) {
    return CATEGORY_LABELS[category] || CATEGORY_LABELS.other;
}

export function serviceStatusText({ shown, total }) {
    if (total === 0) return 'No services are available right now.';
    if (shown === 0) {
        return 'No services match your search or selected category. Try another word or filter.';
    }
    return `Showing ${shown} of ${total} services.`;
}

export function displayValue(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return '';
}
