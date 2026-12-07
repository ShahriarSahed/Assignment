import { useEffect, useMemo, useState } from 'react';
import { HashRouter, Link, NavLink, Route, Routes, useParams } from 'react-router-dom';
import { fetchCustomer, fetchItems } from './api';
import { categoryName, customerFields, customerName, customerRecord, itemName, serviceSearchText, text } from './format';
import ServiceCard from './ServiceCard';
import type { Category, CustomerRecord, ServiceItem } from './types';
import './app.css';

const FILTERS: Category[] = ['all', 'maintenance', 'repairs', 'tyres', 'vehicles', 'other'];

function Header() {
  return (
    <header className="site-header">
      <p><strong>Autokorjaamo Hakola</strong></p>
      <nav aria-label="Main navigation">
        <ul>
          <li><a href="../index.html">Home</a></li>
          <li><a href="../about.html">About</a></li>
          <li><NavLink to="/" end>Services</NavLink></li>
          <li><a href="../contact.html">Contact and service request</a></li>
        </ul>
      </nav>
    </header>
  );
}

type ListingProps = {
  items: ServiceItem[];
  total: number;
  next: string | null;
  loading: boolean;
  error: string;
  loadMore: () => void;
  customer: CustomerRecord | null;
  customerStatus: string;
  customerError: string;
};

function ListingPage(props: ListingProps) {
  const [filter, setFilter] = useState<Category>('all');
  const [search, setSearch] = useState('');
  const visible = useMemo(() => props.items.filter((item) =>
    (filter === 'all' || (filter === 'other' ? !['maintenance', 'repairs', 'tyres', 'vehicles'].includes(categoryNameFromItem(item)) : categoryNameFromItem(item) === filter))
    && serviceSearchText(item).includes(search.trim().toLocaleLowerCase())
  ), [props.items, filter, search]);

  return (
    <main>
      <h1>Our services</h1>
      <p>Autokorjaamo Hakola provides repair and maintenance services in Kauhava. Search the list or choose a category to find the service you need.</p>

      <section className="customer-information" aria-labelledby="customer-information-heading">
        <h2 id="customer-information-heading">Workshop information</h2>
        <p role="status" aria-live="polite" className={props.customerError ? 'is-error' : ''}>
          {props.customerStatus}
        </p>
        {props.customer && <>
          <h3>{customerName(props.customer)}</h3>
          <dl className="customer-details-list">
            {customerFields(props.customer).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          <Hours customer={props.customer} />
        </>}
      </section>

      <section className="listing-section" aria-labelledby="services-heading">
        <h2 id="services-heading">Find a service</h2>
        <div className="listing-tools">
          <div className="search-field">
            <label htmlFor="service-search">Search services</label>
            <input id="service-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="For example, brakes or tyres" autoComplete="off" />
          </div>
          <div className="filter-group" aria-label="Filter services by category">
            {FILTERS.map((value) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{categoryName(value)}</button>)}
          </div>
        </div>

        <p className={props.error ? 'listing-status is-error' : 'listing-status'} role="status" aria-live="polite">
          {props.loading && props.items.length === 0 ? 'Loading services…' : props.error || (props.items.length === 0 ? 'No services are available right now.' : visible.length === 0 ? 'No services match your search or selected category. Try another word or filter.' : `Showing ${visible.length} of ${props.total} services.`)}
        </p>

        {props.items.length > 0 && <div className="service-list" aria-label="Services from the course API">
          {visible.map((item, index) => <ServiceCard key={item.id ?? `${itemName(item)}-${index}`} item={item} />)}
        </div>}

        {props.next && <button type="button" onClick={props.loadMore} disabled={props.loading}>
          {props.loading ? 'Loading…' : 'Show more services'}
        </button>}
        {props.error && props.items.length === 0 && <button type="button" onClick={props.loadMore} disabled={props.loading}>Try again</button>}
      </section>

      <section>
        <h2>Need a repair?</h2>
        <p>Tell us what is wrong with your vehicle using our service request page. We will call you to confirm the appointment time.</p>
        <p><a href="../contact.html">Request a service</a></p>
      </section>
    </main>
  );
}

function categoryNameFromItem(item: ServiceItem): string {
  const raw = item.category;
  const label = typeof raw === 'string' ? raw : raw?.name ?? raw?.title ?? raw?.label ?? '';
  const value = (text(label) || text(item.category_name) || text(item.type) || '').toLocaleLowerCase();
  if (/tyre|tire/.test(value)) return 'tyres';
  if (/brake|repair|fix|fault/.test(value)) return 'repairs';
  if (/maintenance|service|servicing|inspection/.test(value)) return 'maintenance';
  if (/\\bvan\\b|\\bfarm\\b|\\btractor\\b|\\bvehicles?\\b/.test(value)) return 'vehicles';
  const name = [item.name, item.title, item.service_name, item.label].map(text).join(' ').toLocaleLowerCase();
  if (/tyre|tire/.test(name)) return 'tyres';
  if (/brake|repair|fix|fault/.test(name)) return 'repairs';
  if (/maintenance|service|servicing|inspection/.test(name)) return 'maintenance';
  if (/\\bvan\\b|\\bfarm\\b|\\btractor\\b|\\bvehicles?\\b/.test(name)) return 'vehicles';
  return 'other';
}

function Hours({ customer }: { customer: CustomerRecord }) {
  const raw = customer.hours ?? customer.opening_hours ?? customer.openingHours;
  const entries = Array.isArray(raw)
    ? raw.map((entry) => typeof entry === 'string' ? entry : entry && typeof entry === 'object' ? text((entry as Record<string, unknown>).text) || text((entry as Record<string, unknown>).name) : '').filter(Boolean)
    : raw && typeof raw === 'object'
      ? Object.entries(raw).map(([day, value]) => `${day}: ${text(value)}`).filter((entry) => !entry.endsWith(': '))
      : [];
  return entries.length > 0 ? <div className="opening-hours"><h3>Opening hours</h3><ul>{entries.map((entry) => <li key={entry}>{entry}</li>)}</ul></div> : null;
}

function ItemPage({ items }: { items: ServiceItem[] }) {
  const { id } = useParams();
  const item = items.find((entry) => String(entry.id) === id);
  if (!item) return <main><h1>Service not found</h1><p>This service is not in the pages loaded so far. Return to the services list and load more services if needed.</p><Link to="/">Back to services</Link></main>;
  return <main>
    <p><Link to="/">← Back to services</Link></p>
    <h1>{itemName(item)}</h1>
    <p>{text(item.description) || text(item.details) || text(item.summary) || 'More information is not available from the course API.'}</p>
    <p><strong>Category:</strong> {categoryName(categoryNameFromItem(item) as Category)}</p>
    <p><a href="../contact.html">Request this service</a></p>
  </main>;
}

function NotFound() {
  return <main><h1>Page not found</h1><p>The page you requested does not exist.</p><Link to="/">Back to services</Link></main>;
}

function AppContent() {
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [total, setTotal] = useState(0);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [customerStatus, setCustomerStatus] = useState('Loading workshop details…');
  const [customerError, setCustomerError] = useState(false);

  async function loadPage(cursor: string | null, append: boolean): Promise<void> {
    setLoading(true);
    setError('');
    try {
      const page = await fetchItems(cursor, (seconds) => setError(`The server is busy. Trying again in ${seconds} seconds…`));
      if (!page || !Array.isArray(page.items)) throw new Error('The server returned an unexpected services list.');
      const valid = page.items.filter((entry) => entry && typeof entry === 'object');
      setItems((current) => append ? [...current, ...valid] : valid);\n      setError('');
      const parsedTotal = page.total === null || page.total === undefined ? Number.NaN : Number(page.total);
      setTotal(Number.isFinite(parsedTotal) && parsedTotal >= 0 ? parsedTotal : valid.length);
      setNext(page.next === null || page.next === undefined || page.next === '' ? null : String(page.next));
    } catch (caught) {
      setError(caught instanceof Error ? 'The services could not be loaded. Please try again.' : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPage(null, false);
    void fetchCustomer((seconds) => setCustomerStatus(`The server is busy. Trying again in ${seconds} seconds…`))
      .then((response) => {
        const record = customerRecord(response);
        setCustomer(record);
        const hasDetails = customerFields(record).length > 0;
        setCustomerStatus(hasDetails ? '' : 'Workshop contact details and opening hours have not been provided by the API.');
      })
      .catch(() => {
        setCustomerError(true);
        setCustomerStatus('Workshop details could not be loaded. Please try again later.');
      });
  }, []);

  return <HashRouter>
    <Header />
    <Routes>
      <Route path="/" element={<ListingPage items={items} total={total} next={next} loading={loading} error={error} loadMore={() => void loadPage(next, items.length > 0)} customer={customer} customerStatus={customerStatus} customerError={customerError} />} />
      <Route path="/item/:id" element={<ItemPage items={items} />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    <footer><p>Autokorjaamo Hakola · Kauhava, Finland</p></footer>
  </HashRouter>;
}

export default function App() {
  return <AppContent />;
}