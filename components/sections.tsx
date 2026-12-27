import type { ReactNode } from 'react';
import type { Content, SectionKey } from '../lib/content';
import { pageBoxUrl, videoEmbedUrl } from '../lib/embed';
import type { FacebookPhoto, FacebookVideo } from '../lib/facebook-map';
import { splitMatches, type FeedItem } from '../lib/feed';
import { thaiDate } from '../lib/format';
import { NewsGrid } from './NewsGrid';

export type PageData = { content: Content; feed: FeedItem[]; photos: FacebookPhoto[]; videos: FacebookVideo[] };

const paragraphs = (value: string) =>
  value
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((part, i) => (
      <p key={i} className="lines">
        {part}
      </p>
    ));

function About({ content }: PageData) {
  const { about } = content;
  if (!about.title && !about.body) return null;
  return (
    <section id="about" className="band">
      {about.pillars.length > 0 && (
        <ul className="pillars wrap">
          {about.pillars.map((pillar, i) => (
            <li key={i}>
              <strong>{pillar.title}</strong>
              <span>{pillar.subtitle}</span>
              {pillar.text && <p>{pillar.text}</p>}
            </li>
          ))}
        </ul>
      )}
      <div className="wrap about">
        <div className="about-text">
          <h2>{about.title}</h2>
          {paragraphs(about.body)}
        </div>
        <div className={about.image ? 'about-side has-pic' : 'about-side'}>
          {about.image && <img src={about.image} alt="" loading="lazy" />}
          {about.calloutTitle && (
            <div className="plate">
              <p className="plate-title">{about.calloutTitle}</p>
              {about.calloutText && <p>{about.calloutText}</p>}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Programs({ content }: PageData) {
  const items = content.programs.items.filter((item) => item.name);
  if (!items.length) return null;
  return (
    <section id="programs" className="band band-mist">
      <div className="wrap">
        <h2>{content.programs.title}</h2>
        {content.programs.intro && <p className="intro">{content.programs.intro}</p>}
        <ul className="programs">
          {items.map((item, i) => (
            <li key={i}>
              {item.image && <img src={item.image} alt="" loading="lazy" />}
              <h3>{item.name}</h3>
              <div>
                {item.text && <p className="lines">{item.text}</p>}
                <dl>
                  {item.ages && (
                    <div>
                      <dt>อายุ</dt>
                      <dd>{item.ages}</dd>
                    </div>
                  )}
                  {item.schedule && (
                    <div>
                      <dt>เวลาฝึก</dt>
                      <dd>{item.schedule}</dd>
                    </div>
                  )}
                  {item.fee && (
                    <div>
                      <dt>ค่าฝึก</dt>
                      <dd>{item.fee}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Matches({ content }: PageData) {
  const { upcoming, results } = splitMatches(content.matches.items);
  if (!upcoming.length && !results.length) return null;
  const column = (title: string, rows: typeof upcoming) =>
    rows.length > 0 && (
      <div>
        <h3>{title}</h3>
        <ul className="matches">
          {rows.map((match, i) => (
            <li key={i}>
              <span className="match-when">
                {thaiDate(match.date, 'short')}
                {match.competition && <small>{match.competition}</small>}
              </span>
              <span className="match-teams">
                {match.team || content.site.nickname}
                <b>{match.ourScore && match.theirScore ? `${match.ourScore} - ${match.theirScore}` : match.time || 'พบ'}</b>
                {match.opponent}
              </span>
              {match.venue && <span className="match-venue">{match.venue}</span>}
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <section id="matches" className="band">
      <div className="wrap">
        <h2>{content.matches.title}</h2>
        <div className="match-cols">
          {column('นัดต่อไป', upcoming.slice(0, 6))}
          {column('ผลล่าสุด', results.slice(0, 6))}
        </div>
      </div>
    </section>
  );
}

function News({ content, feed }: PageData) {
  const { pageUrl, showPageBox } = content.facebook;
  const hasPosts = feed.some((item) => item.external);
  // เมื่อดึงโพสต์ผ่าน API ได้แล้ว ไม่ต้องแสดงกล่องเพจซ้ำ
  const box = showPageBox && !hasPosts ? pageBoxUrl(pageUrl) : null;
  if (!feed.length && !box) return null;
  return (
    <section id="news" className="band band-mist">
      <div className="wrap">
        <div className="head-row">
          <h2>{content.news.title}</h2>
          {feed.length > 5 && <a href="/news">ดูข่าวทั้งหมด</a>}
        </div>
        <div className={box && feed.length ? 'news-with-box' : undefined}>
          {feed.length > 0 && <NewsGrid items={feed.slice(0, box ? 4 : 5)} lead />}
          {box && (
            <div className={feed.length ? 'page-box' : 'page-box page-box-alone'}>
              <iframe src={box} title="โพสต์ล่าสุดจากเพจ Facebook" loading="lazy" />
              <div>
                <p>ติดตามภาพซ้อม บรรยากาศวันแข่ง และประกาศล่าสุดได้ที่เพจของเรา</p>
                <a className="btn btn-dark" href={pageUrl} target="_blank" rel="noopener noreferrer">
                  เปิดเพจ Facebook
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Videos({ content, videos }: PageData) {
  const items = [...content.videos.items, ...(content.facebook.showVideos ? videos : [])]
    .flatMap(({ title, url }) => {
      const embedUrl = videoEmbedUrl(url);
      return embedUrl ? [{ title, embedUrl }] : [];
    })
    .filter((item, i, all) => all.findIndex((other) => other.embedUrl === item.embedUrl) === i)
    .slice(0, 6);
  if (!items.length) return null;
  return (
    <section id="videos" className="band band-dark">
      <div className="wrap">
        <h2>{content.videos.title}</h2>
        <ul className="videos">
          {items.map((item) => (
            <li key={item.embedUrl}>
              <div className="video-frame">
                <iframe src={item.embedUrl} title={item.title || 'วิดีโอ'} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              </div>
              {item.title && <p>{item.title}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Gallery({ content, photos }: PageData) {
  const own = content.gallery.items
    .filter((item) => item.image)
    .map((item) => ({ src: item.image, caption: item.caption, url: item.image }));
  const fromPage = content.facebook.showPhotos ? photos : [];
  const items = [...own, ...fromPage].slice(0, 12);
  if (!items.length) return null;
  return (
    <section id="gallery" className="band">
      <div className="wrap">
        <h2>{content.gallery.title}</h2>
        <ul className="gallery">
          {items.map((item) => (
            <li key={item.src}>
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                <img src={item.src} alt={item.caption.slice(0, 120) || 'ภาพกิจกรรม'} loading="lazy" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Facilities({ content }: PageData) {
  const items = content.facilities.items.filter((item) => item.title);
  if (!items.length) return null;
  return (
    <section id="facilities" className="band band-dark">
      <div className="wrap facilities">
        <h2>{content.facilities.title}</h2>
        <ul>
          {items.map((item, i) => (
            <li key={i}>
              {item.image && <img src={item.image} alt="" loading="lazy" />}
              <h3>{item.title}</h3>
              <p className="lines">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Staff({ content }: PageData) {
  const items = content.staff.items.filter((item) => item.name);
  if (!items.length) return null;
  return (
    <section id="staff" className="band">
      <div className="wrap">
        <h2>{content.staff.title}</h2>
        <ul className="staff">
          {items.map((person, i) => (
            <li key={i} className={person.quote ? 'has-quote' : undefined}>
              <span className={person.photo ? 'portrait' : 'portrait portrait-empty'}>
                <img src={person.photo || '/img/logo-small.webp'} alt="" loading="lazy" />
              </span>
              <div>
                {person.quote && <blockquote>{person.quote}</blockquote>}
                <h3>{person.name}</h3>
                <p>{[person.role, person.credential].filter(Boolean).join(', ')}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const SECTIONS: Record<SectionKey, (data: PageData) => ReactNode> = {
  about: About,
  programs: Programs,
  matches: Matches,
  news: News,
  videos: Videos,
  gallery: Gallery,
  facilities: Facilities,
  staff: Staff,
};

const NAV_LABELS: Partial<Record<SectionKey, string>> = {
  about: 'เกี่ยวกับเรา',
  programs: 'หลักสูตร',
  matches: 'การแข่งขัน',
  news: 'ข่าวสาร',
  gallery: 'ภาพกิจกรรม',
  facilities: 'สนามและศูนย์ฝึก',
  staff: 'ทีมงาน',
};

/** เรียงตามที่ตั้งไว้ในหลังบ้าน ส่วนที่ยังไม่มีข้อมูลจะไม่แสดงทั้งบนหน้าและในเมนู */
export function renderSections(data: PageData) {
  const shown = data.content.layout
    .filter((entry) => entry.visible)
    .map(({ key }) => ({ key, node: SECTIONS[key](data) }))
    .filter((entry) => entry.node);
  const nav = shown.flatMap(({ key }) => {
    const label = NAV_LABELS[key];
    return label ? [{ href: `/#${key}`, label }] : [];
  });
  return { shown, nav: [...nav, { href: '/#contact', label: 'ติดต่อ' }] };
}
