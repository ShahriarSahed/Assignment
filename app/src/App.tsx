import { use, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useParams } from 'react-router';
import { useServices, useWorkshop } from './queries';
import { PAGE_SIZE } from './config';
import {
  categoryName,
  categoryOf,
  customerFields,
  customerName,
  formatIncludes,
  formatOpeningHours,
  formatPrice,
  itemName,
  serviceSearchText,
  text
} from './format';
import { CustomerContext } from './CustomerContext';
import ServiceCard from './ServiceCard';
import type { Category, CustomerRecord } from './types';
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

function ListingPage() {
  const services = useServices();
  const workshop = useWorkshop();
  const [filter, setFilter] = useState<Category>('all');
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE_SIZE);
  const items = services.data ?? [];
  const customer = workshop.data;
  const customerStatus = workshop.isPending
    ? pendingMessage(workshop.failureCount, 'Loading workshop details…', workshop.isPaused)
    : workshop.isError
      ? 'Workshop details could not be refreshed. Please try again.'
      : customer && !customerName(customer) && customerFields(customer).length === 0 && formatOpeningHours(customer).length === 0
        ? 'Workshop contact details and opening hours have not been provided by the API.'
        : workshop.isFetching ? 'Refreshing workshop details…' : '';

  const visible = useMemo(
    () => items.filter((item) =>
      (filter === 'all' || categoryOf(item) === filter)
      && serviceSearchText(item).includes(search.trim().toLocaleLowerCase())
    ),
    [items, filter, search]
  );
  const displayed = visible.slice(0, shown);

  return (
    <main>
      <h1>Our services</h1>
      <p>
        Autokorjaamo Hakola provides repair and maintenance services in Kauhava.
        Search the list or choose a category to find the service you need.
      </p>

      <section className="customer-information" aria-labelledby="customer-information-heading">
        <h2 id="customer-information-heading">Workshop information</h2>
        <p role="status" aria-live="polite" className={workshop.isError ? 'is-error' : ''}>
          {customerStatus}
        </p>
        {workshop.isError && <button type="button" onClick={() => void workshop.refetch()} disabled={workshop.isFetching}>Try again</button>}
        {customer && (
          <>
            <h3>{customerName(customer)}</h3>
            <dl className="customer-details-list">
              {customerFields(customer).map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
            <Hours customer={customer} />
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
              onChange={(event) => { setSearch(event.target.value); setShown(PAGE_SIZE); }}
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
                onClick={() => { setFilter(value); setShown(PAGE_SIZE); }}
              >
                {categoryName(value)}
              </button>
            ))}
          </div>
        </div>

        <p className={services.isError ? 'listing-status is-error' : 'listing-status'} role={services.isError ? 'alert' : 'status'} aria-live="polite">
          {services.isPending
            ? pendingMessage(services.failureCount, 'Loading services…', services.isPaused)
            : services.isError
              ? 'The services could not be loaded or refreshed. Please try again.'
              : items.length === 0
                ? 'No services are available right now.'
                : visible.length === 0
                  ? 'No services match your search or selected category. Try another word or filter.'
                  : `Showing ${displayed.length} of ${visible.length} matching services (${items.length} total).`}
        </p>
        {services.isFetching && !services.isPending && (
          <p role="status">{pendingMessage(services.failureCount, 'Refreshing services…', services.isPaused)}</p>
        )}
        {services.isPaused && !services.isPending && <p role="status">Waiting for an internet connection…</p>}

        {displayed.length > 0 && (
          <div className="service-list" aria-label="Services from the course API">
            {displayed.map((item, index) => (
              <ServiceCard key={item.id ?? `${itemName(item)}-${index}`} item={item} />
            ))}
          </div>
        )}
        {shown < visible.length && (
          <button type="button" onClick={() => setShown((count) => count + PAGE_SIZE)}>Show more services</button>
        )}
        {services.isError && (
          <button type="button" onClick={() => void services.refetch()} disabled={services.isFetching}>Try again</button>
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
  const entries = formatOpeningHours(customer);

  return entries.length > 0 ? (
    <div className="opening-hours">
      <h3>Opening hours</h3>
      <ul>{entries.map((entry) => <li key={entry}>{entry}</li>)}</ul>
    </div>
  ) : null;
}

function pendingMessage(failureCount: number, initial: string, paused: boolean) {
  if (paused) return 'Waiting for an internet connection…';
  return failureCount > 0 ? `Server busy. Trying again (${failureCount}/3)…` : initial;
}

function ItemPage() {
  const { id } = useParams();
  const services = useServices();
  const item = services.data?.find((entry) => String(entry.id) === id);

  if (item) {
    const description = text(item.description) || text(item.details) || text(item.summary) || text(item.content);
    const price = formatPrice(item.price_from ?? item.price);
    const duration = text(item.duration_h) ? `${text(item.duration_h)} h` : text(item.duration) || text(item.estimated_time) || text(item.time_required);
    const includes = formatIncludes(item.includes);
    return (
      <main>
        <p><Link to="/">← Back to services</Link></p>
        <h1>{itemName(item)}</h1>
        {services.isFetching && <p role="status">{pendingMessage(services.failureCount, 'Refreshing service details…', services.isPaused)}</p>}
        {services.isError && <div role="alert">Could not refresh service details. <button type="button" onClick={() => void services.refetch()}>Try again</button></div>}
        {description && <p>{description}</p>}
        {(price || duration || includes) && (
          <dl className="customer-details-list">
            {price && <div><dt>{item.price_from != null ? 'Price from' : 'Price'}</dt><dd>{price}</dd></div>}
            {duration && <div><dt>Estimated time</dt><dd>{duration}</dd></div>}
            {includes && <div><dt>Includes</dt><dd>{includes}</dd></div>}
          </dl>
        )}
        {!description && !price && !duration && !includes && <p>More information is not available from the course API.</p>}
        <p><strong>Category:</strong> {categoryName(categoryOf(item))}</p>
        <p><a href="../contact.html">Request this service</a></p>
      </main>
    );
  }

  if (services.isError) {
    return (
      <main>
        <h1>Could not load this service yet</h1>
        <p role="alert">The services could not be loaded. Please try again.</p>
        <button type="button" onClick={() => void services.refetch()} disabled={services.isFetching}>Try again</button>
        <p><Link to="/">Back to services</Link></p>
      </main>
    );
  }

  if (services.isPending || services.isFetching || services.isPaused) {
    return <main><p role="status">{pendingMessage(services.failureCount, 'Looking up service details…', services.isPaused)}</p></main>;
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

function AppContent() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<ListingPage />} />
        <Route path="/item/:id" element={<ItemPage />} />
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

  return <AppContent />;
}
