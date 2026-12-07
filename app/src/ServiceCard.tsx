import { Link } from 'react-router';
import { categoryName, categoryOf, formatIncludes, formatPrice, itemName, text } from './format';
import type { ServiceItem } from './types';

type ServiceCardProps = { item: ServiceItem };

function safeImage(item: ServiceItem): string {
  const source = item.image ?? item.image_url ?? item.photo;
  const raw = typeof source === 'string'
    ? source
    : source && typeof source === 'object'
      ? source.url ?? source.src ?? source.href ?? ''
      : '';

  if (!raw) return '';

  try {
    const url = new URL(raw, window.location.href);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

export default function ServiceCard({ item }: ServiceCardProps) {
  const category = categoryOf(item);
  const title = itemName(item);
  const price = formatPrice(item.price_from ?? item.price);
  const duration = text(item.duration_h)
    ? `${text(item.duration_h)} h`
    : text(item.duration) || text(item.estimated_time) || text(item.time_required);
  const includes = formatIncludes(item.includes);
  const description = text(item.description) || text(item.details) || text(item.summary) || text(item.content);
  const image = safeImage(item);
  const id = item.id === undefined || item.id === null ? '' : String(item.id);

  return (
    <article className="service-card" data-category={category}>
      {image && (
        <img
          className="service-card__image"
          src={image}
          alt=""
          loading="lazy"
          onError={(event) => event.currentTarget.remove()}
        />
      )}
      <h3>{id ? <Link to={`/item/${encodeURIComponent(id)}`}>{title}</Link> : title}</h3>
      {description && <p>{description}</p>}
      {(price || duration || includes) && (
        <p className="service-card__details">
          {price && (
            <span>
              {item.price_from !== null && item.price_from !== undefined ? 'Price from: ' : 'Price: '}
              {price}
            </span>
          )}
          {duration && <span>{price ? ' · ' : ''}Estimated time: {duration}</span>}
          {includes && <span>{price || duration ? ' · ' : ''}Includes: {includes}</span>}
        </p>
      )}
      <p className="service-category">{categoryName(category)}</p>
    </article>
  );
}
