import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useParams } from 'react-router';
import { fetchCustomer, fetchItems } from './api';
import {
  categoryName,
  categoryOf,
  customerFields,
  customerName,
  customerRecord,
  itemName,
  serviceSearchText,
  text
} from './format';
import { CustomerContext } from './CustomerContext';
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
  retry: () => void;
  customer: CustomerRecord | null;
  customerStatus: string;
  customerError: boolean;
};

function ListingPage(props: ListingProps) {
  const [filter, setFilter] = useState<Category>('all');
  const [search, setSearch] = useState('');

  const visible = useMemo(
    () => props.items.filter((item) =>
      (filter === 'all' || categoryOf(item) === filter)
      && serviceSearchText(item).includes(search.trim().toLocaleLowerCase())
    ),
    [props.items, filter, search]
  );

  return (
    <main>
      <h1>Our services</h1>
      <p>
        Autokorjaamo Hakola provides repair and maintenance services in Kauhava.
        Search the list or choose a category to find the service you need.
      </p>

      <section className="customer-information" aria-labelledby="customer-information-heading">
        <h2 id="customer-information-heading">Workshop information</h2>
        <p role="status" aria-live="polite" className={props.customerError ? 'is-error' : ''}>
          {props.customerStatus}
        </p>
        {props.customer && (
          <>
            <h3>{customerName(props.customer)}</h3>
            <dl className="customer-details-list">
              {customerFields(props.customer).map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
            <Hours customer={props.customer} />
          </>
        )}
      </section>

      <section className="listing-section" aria-labelledby="services-heading">
        <h2 id="services-heading">Find a service</h2>
        <div className="listing-tools">
          <div className="search-field">
            <label htmlFor="service-search">Search services</label>
            <input
              id="service-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="For example, brakes or tyres"
              autoComplete="off"
            />
          </div>
          <div className="filter-group" aria-label="Filter services by category">
            {FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {categoryName(value)}
              </button>
            ))}
          </div>
        </div>

        <p className={props.error ? 'listing-status is-error' : 'listing-status'} role="status" aria-live="polite">
          {props.loading && props.items.length === 0
            ? 'Loading services…'
            : props.error
              ? props.error
              : props.items.length === 0
                ? 'No services are available right now.'
                : visible.length === 0
                  ? 'No services match your search or selected category. Try another word or filter.'
                  : `Showing ${visible.length} of ${props.total} services.`}
        </p>

        {props.items.length > 0 && (
          <div className="service-list" aria-label="Services from the course API">
            {visible.map((item, index) => (
              <ServiceCard key={item.id ?? `${itemName(item)}-${index}`} item={item} />
            ))}
          </div>
        )}

        {props.next && (
          <button type="button" onClick={props.loadMore} disabled={props.loading}>
            {props.loading ? 'Loading…' : 'Show more services'}
          </button>
        )}
        {props.error && props.items.length === 0 && (
          <button type="button" onClick={props.retry} disabled={props.loading}>Try again</button>
        )}
      </section>

      <section>
        <h2>Need a repair?</h2>
        <p>
          Tell us what is wrong with your vehicle using our service request page.
          We will call you to confirm the appointment time.
        </p>
        <p><a href="../contact.html">Request a service</a></p>
      </section>
    </main>
  );
}

function Hours({ customer }: { customer: CustomerRecord }) {
  const raw = customer.hours ?? customer.opening_hours ?? customer.openingHours;
  const entries = Array.isArray(raw)
    ? raw.map((entry) =>
      typeof entry === 'string'
        ? entry
        : entry && typeof entry === 'object'
          ? text((entry as Record<string, unknown>).text) || text((entry as Record<string, unknown>).name)
          : ''
    ).filter(Boolean)
    : raw && typeof raw === 'object'
      ? Object.entries(raw as Record<string, unknown>)
        .map(([day, value]) => `${day}: ${text(value)}`)
        .filter((entry) => !entry.endsWith(': '))
      : [];

  return entries.length > 0 ? (
    <div className="opening-hours">
      <h3>Opening hours</h3>
      <ul>{entries.map((entry) => <li key={entry}>{entry}</li>)}</ul>
    </div>
  ) : null;
}

type ItemPageProps = {
  items: ServiceItem[];
  next: string | null;
  loading: boolean;
  error: string;
  loadMore: () => void;
};

function ItemPage({ items, next, loading, error, loadMore }: ItemPageProps) {
  const { id } = useParams();
  const item = items.find((entry) => String(entry.id) === id);

  // A direct link can point to an item on a later cursor page. Load pages until it is found.
  useEffect(() => {
    if (!item && next && !loading && !error) loadMore();
  }, [item, next, loading, error, loadMore]);

  if (item) {
    return (
      <main>
        <p><Link to="/">← Back to services</Link></p>
        <h1>{itemName(item)}</h1>
        <p>
          {text(item.description) || text(item.details) || text(item.summary) ||
            'More information is not available from the course API.'}
        </p>
        <p><strong>Category:</strong> {categoryName(categoryOf(item))}</p>
        <p><a href="../contact.html">Request this service</a></p>
      </main>
    );
  }

  if (error) {
    return (
      <main>
        <h1>Could not load this service yet</h1>
        <p role="alert">{error}</p>
        {next && <button type="button" onClick={loadMore} disabled={loading}>Try again</button>}
        <p><Link to="/">Back to services</Link></p>
      </main>
    );
  }

  if (loading || next) {
    return <main><p role="status">Looking up service details…</p></main>;
  }

  return (
    <main>
      <h1>Service not found</h1>
      <p>This service is not available in the course API.</p>
      <Link to="/">Back to services</Link>
    </main>
  );
}

function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>The page you requested does not exist.</p>
      <Link to="/">Back to services</Link>
    </main>
  );
}

type AppContentProps = { customerId: number };

function AppContent({ customerId }: AppContentProps) {
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [total, setTotal] = useState(0);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [customerStatus, setCustomerStatus] = useState('Loading workshop details…');
  const [customerError, setCustomerError] = useState(false);
  const listController = useRef<AbortController | null>(null);

  const loadPage = useCallback(async (
    cursor: string | null,
    append: boolean,
    signal: AbortSignal
  ): Promise<void> => {
    setLoading(true);
    setError('');

    try {
      const page = await fetchItems(
        customerId,
        cursor,
        (seconds) => {
          if (!signal.aborted) {
            setError(`The server is busy. Trying again in ${Math.ceil(seconds)} seconds…`);
          }
        },
        signal
      );

      if (!Array.isArray(page.items)) {
        throw new Error('The server returned an unexpected services list.');
      }

      const valid = page.items.filter((entry) => entry && typeof entry === 'object');
      setItems((current) => append ? [...current, ...valid] : valid);

      const parsedTotal = page.total === null || page.total === undefined
        ? Number.NaN
        : Number(page.total);
      setTotal(Number.isFinite(parsedTotal) && parsedTotal >= 0 ? parsedTotal : valid.length);
      setNext(page.next === null || page.next === undefined || page.next === ''
        ? null
        : String(page.next));
      setError('');
    } catch (caught) {
      if (signal.aborted || (caught instanceof Error && caught.name === 'AbortError')) return;
      setError(caught instanceof Error
        ? 'The services could not be loaded. Please try again.'
        : 'An unexpected error occurred.');
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    const servicesController = new AbortController();
    const customerController = new AbortController();
    listController.current = servicesController;

    void loadPage(null, false, servicesController.signal);

    void fetchCustomer(
      customerId,
      (seconds) => {
        if (!customerController.signal.aborted) {
          setCustomerStatus(`The server is busy. Trying again in ${Math.ceil(seconds)} seconds…`);
        }
      },
      customerController.signal
    )
      .then((response) => {
        const record = customerRecord(response);
        setCustomer(record);
        const hasDetails = Boolean(customerName(record)) || customerFields(record).length > 0;
        setCustomerStatus(hasDetails
          ? ''
          : 'Workshop contact details and opening hours have not been provided by the API.');
      })
      .catch((caught: unknown) => {
        if (customerController.signal.aborted ||
          (caught instanceof Error && caught.name === 'AbortError')) return;
        setCustomerError(true);
        setCustomerStatus('Workshop details could not be loaded. Please try again later.');
      });

    return () => {
      servicesController.abort();
      customerController.abort();
    };
  }, [customerId, loadPage]);

  const loadMore = useCallback(() => {
    if (!next || loading) return;

    listController.current?.abort();
    const controller = new AbortController();
    listController.current = controller;
    void loadPage(next, items.length > 0, controller.signal);
  }, [next, loading, items.length, loadPage]);

  const retryInitial = useCallback(() => {
    if (loading) return;

    listController.current?.abort();
    const controller = new AbortController();
    listController.current = controller;
    void loadPage(null, false, controller.signal);
  }, [loading, loadPage]);

  return (
    <>
      <Header />
      <Routes>
        <Route
          path="/"
          element={(
            <ListingPage
              items={items}
              total={total}
              next={next}
              loading={loading}
              error={error}
              loadMore={loadMore}
              retry={retryInitial}
              customer={customer}
              customerStatus={customerStatus}
              customerError={customerError}
            />
          )}
        />
        <Route
          path="/item/:id"
          element={(
            <ItemPage
              items={items}
              next={next}
              loading={loading}
              error={error}
              loadMore={loadMore}
            />
          )}
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <footer><p>Autokorjaamo Hakola · Kauhava, Finland</p></footer>
    </>
  );
}

export default function App() {
  const customerId = use(CustomerContext);

  if (customerId === null) {
    return (
      <main>
        <h1>Configuration error</h1>
        <p>The course customer number provider is missing.</p>
      </main>
    );
  }

  return <AppContent customerId={customerId} />;
}
