import type { ReactNode } from 'react';
import type { Content } from '../lib/content';
import { LiveLink, LiveProvider } from './Live';

export type NavItem = { href: string; label: string };

const SOCIALS = [
  ['facebook', 'Facebook'],
  ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'],
  ['youtube', 'YouTube'],
  ['line', 'LINE'],
] as const;

export function Shell({ content, nav, children }: { content: Content; nav: NavItem[]; children: ReactNode }) {
  const { site, contact } = content;
  const logo = site.logo || '/img/logo.webp';
  const socials = SOCIALS.filter(([key]) => contact[key]);
  const links = (
    <>
      {nav.map((item) => (
        <a key={item.href} href={item.href}>
          {item.label}
        </a>
      ))}
    </>
  );

  return (
    <LiveProvider>
      <a className="skip" href="#main">
        ข้ามไปที่เนื้อหา
      </a>
      <header className="top">
        <div className="wrap top-row">
          <a href="/" className="brand">
            <img src={logo} alt="" width="52" height="52" />
            <span>
              {site.name}
              <small>{site.nickname}</small>
            </span>
          </a>
          <nav className="top-nav" aria-label="เมนูหลัก">
            {links}
          </nav>
          <LiveLink />
          <details className="menu">
            <summary>เมนู</summary>
            <nav aria-label="เมนูหลักบนมือถือ">{links}</nav>
          </details>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer id="contact" className="foot">
        <div className="wrap foot-grid">
          <div className="foot-lead">
            <h2>{contact.title}</h2>
            {contact.text && <p>{contact.text}</p>}
            <div className="actions">
              {contact.phone && (
                <a className="btn" href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>
                  โทร {contact.phone}
                </a>
              )}
              {contact.line && (
                <a className="btn" href={contact.line} target="_blank" rel="noopener noreferrer">
                  แชตทาง LINE
                </a>
              )}
              {!contact.phone && !contact.line && contact.facebook && (
                <a className="btn" href={contact.facebook} target="_blank" rel="noopener noreferrer">
                  ทักเพจ Facebook
                </a>
              )}
            </div>
          </div>
          <dl className="foot-facts">
            {contact.address && (
              <div>
                <dt>ที่ตั้ง</dt>
                <dd className="lines">
                  {contact.address}
                  {contact.mapUrl && (
                    <a href={contact.mapUrl} target="_blank" rel="noopener noreferrer">
                      เปิดแผนที่
                    </a>
                  )}
                </dd>
              </div>
            )}
            {contact.email && (
              <div>
                <dt>อีเมล</dt>
                <dd>
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </dd>
              </div>
            )}
            {socials.length > 0 && (
              <div>
                <dt>ติดตามเรา</dt>
                <dd className="socials">
                  {socials.map(([key, label]) => (
                    <a key={key} href={contact[key]} target="_blank" rel="noopener noreferrer">
                      {label}
                    </a>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </div>
        <div className="wrap foot-end">
          <img src={logo} alt="" width="72" height="72" loading="lazy" />
          <p>
            {site.motto}
            <br />
            &copy; {new Date().getFullYear()} {site.name}
          </p>
        </div>
      </footer>
    </LiveProvider>
  );
}
