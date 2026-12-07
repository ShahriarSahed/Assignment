import type { Category, CustomerRecord, ServiceItem } from './types';

export function text(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function categoryFromText(value: string): Exclude<Category, 'all'> | null {
  const valueLower = value.toLocaleLowerCase();
  if (/tyre|tire/.test(valueLower)) return 'tyres';
  if (/brake|repair|fix|fault/.test(valueLower)) return 'repairs';
  if (/maintenance|service|servicing|inspection/.test(valueLower)) return 'maintenance';
  if (/\bvan\b|\bfarm\b|\btractor\b|\bvehicles?\b/.test(valueLower)) return 'vehicles';
  return null;
}

export function categoryOf(item: ServiceItem): Exclude<Category, 'all'> {
  const rawCategory = item.category;
  const explicit = typeof rawCategory === 'string'
    ? rawCategory
    : rawCategory?.name ?? rawCategory?.title ?? rawCategory?.label ?? rawCategory?.slug ?? '';
  const direct = categoryFromText(text(explicit) || text(item.category_name) || text(item.type) || text(item.group));
  if (direct) return direct;
  const name = [item.name, item.title, item.service_name, item.label].map(text).join(' ');
  const fromName = categoryFromText(name);
  if (fromName) return fromName;
  return categoryFromText([item.description, item.details, item.summary].map(text).join(' ')) ?? 'other';
}

export function categoryName(category: Category): string {
  const labels: Record<Category, string> = {
    all: 'All services',
    maintenance: 'Maintenance',
    repairs: 'Repairs',
    tyres: 'Tyres',
    vehicles: 'Vans and farm vehicles',
    other: 'Other services'
  };
  return labels[category];
}

export function itemName(item: ServiceItem): string {
  return text(item.name) || text(item.title) || text(item.service_name) || text(item.label) || 'Service details';
}

export function formatPrice(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  const amount = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat('en-FI', { style: 'currency', currency: 'EUR' }).format(amount)
    : text(value);
}

export function formatIncludes(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((entry) => {
      if (entry && typeof entry === 'object') {
        const record = entry as Record<string, unknown>;
        return text(record.name) || text(record.label) || text(record.title);
      }
      return text(entry);
    }).filter(Boolean).join(', ');
  }
  return text(value);
}

export function customerRecord(response: CustomerRecord | { customer?: CustomerRecord }): CustomerRecord {
  if ('customer' in response && response.customer) return response.customer;
  return response as CustomerRecord;
}

export function customerName(customer: CustomerRecord): string {
  return text(customer.company) || text(customer.name) || text(customer.business_name) || text(customer.title);
}

export function customerFields(customer: CustomerRecord): Array<[string, string]> {
  const contact = customer.contact && typeof customer.contact === 'object' ? customer.contact : {};
  const person = typeof customer.contact === 'string'
    ? customer.contact
    : text(contact.name) || text(contact.person) || text(customer.contact_name);
  const fields: Array<[string, string]> = [
    ['Address', text(customer.address) || text(customer.street_address) || text(customer.location)],
    ['Town', text(customer.town) || text(customer.city)],
    ['Contact person', person],
    ['Phone', text(customer.phone) || text(customer.telephone) || text(contact.phone)],
    ['Email', text(customer.email) || text(contact.email)],
    ['Website', text(customer.website) || text(customer.url)]
  ];
  return fields.filter(([, value]) => Boolean(value));
}

export function serviceSearchText(item: ServiceItem): string {
  const includes = Array.isArray(item.includes) ? item.includes.map(text).join(' ') : text(item.includes);
  return [item.name, item.title, item.description, item.details, item.summary, item.category_name,
    typeof item.category === 'string' ? item.category : item.category?.name, item.type,
    item.price_from, item.duration_h, includes].map(text).join(' ').toLocaleLowerCase();
}

/** Convert the course API's opening-hour rows to human-readable text. */
export function formatOpeningHours(customer: CustomerRecord): string[] {
  const raw = customer.hours ?? customer.opening_hours ?? customer.openingHours;
  if (typeof raw === 'string') return text(raw) ? [text(raw)] : [];
  if (Array.isArray(raw)) {
    return raw.flatMap((entry: unknown) => {
      if (typeof entry === 'string') return text(entry) ? [text(entry)] : [];
      if (!entry || typeof entry !== 'object') return [];
      const row = entry as Record<string, unknown>;
      const days = text(row.days) || text(row.day);
      const open = text(row.open);
      const close = text(row.close);
      const note = text(row.note);
      const interval = open && close ? `${open}–${close}` : '';
      const details = [interval, note].filter(Boolean).join(' · ');
      const line = details ? [days, details].filter(Boolean).join(': ') : text(row.text) || text(row.name);
      return line ? [line] : [];
    });
  }
  if (raw && typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>).flatMap(([day, value]) => {
      const hours = text(value);
      return hours ? [`${day}: ${hours}`] : [];
    });
  }
  return [];
}
