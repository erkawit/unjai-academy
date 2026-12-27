import type { FeedItem } from '../lib/feed';
import { thaiDate } from '../lib/format';

export function NewsGrid({ items, lead = false }: { items: FeedItem[]; lead?: boolean }) {
  return (
    <div className={lead ? 'news news-lead' : 'news'}>
      {items.map((item) => (
        <a
          key={item.key}
          className="news-item"
          href={item.href}
          {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          <span className={item.image ? 'news-pic' : 'news-pic news-pic-empty'}>
            <img src={item.image || '/img/logo-small.webp'} alt="" loading="lazy" />
          </span>
          <span className="news-text">
            <span className="news-meta">
              {thaiDate(item.date)}
              {item.external && ' จากเพจ Facebook'}
            </span>
            <strong>{item.title}</strong>
            {item.excerpt && <span className="news-excerpt">{item.excerpt}</span>}
          </span>
        </a>
      ))}
    </div>
  );
}
