export type ServiceItem = {
  id?: number | string;
  name?: string | null;
  title?: string | null;
  service_name?: string | null;
  label?: string | null;
  description?: string | null;
  details?: string | null;
  summary?: string | null;
  content?: string | null;
  category?: string | { name?: string; title?: string; label?: string; slug?: string } | null;
  category_name?: string | null;
  type?: string | null;
  group?: string | null;
  service_type?: string | null;
  price_from?: number | string | null;
  price?: number | string | null;
  duration_h?: number | string | null;
  duration?: string | null;
  estimated_time?: string | null;
  time_required?: string | null;
  includes?: unknown;
  image?: string | { url?: string; src?: string; href?: string } | null;
  image_url?: string | null;
  photo?: string | null;
};

export type ItemsPage = {
  items: ServiceItem[];
  total?: number;
  next?: string | null;
};

export type CustomerRecord = {
  company?: string;
  name?: string;
  business_name?: string;
  title?: string;
  address?: string;
  street_address?: string;
  location?: string;
  town?: string;
  city?: string;
  contact?: string | { name?: string; person?: string; phone?: string; email?: string };
  contact_name?: string;
  phone?: string;
  telephone?: string;
  email?: string;
  website?: string;
  url?: string;
  hours?: unknown;
  opening_hours?: unknown;
  openingHours?: unknown;
};

export type CustomerResponse = CustomerRecord | { customer?: CustomerRecord };
export type Category = 'all' | 'maintenance' | 'repairs' | 'tyres' | 'vehicles' | 'other';