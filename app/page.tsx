import { Fragment } from 'react';
import { LiveStage } from '../components/Live';
import { Pitch } from '../components/Pitch';
import { renderSections } from '../components/sections';
import { Shell } from '../components/Shell';
import { getPageData } from '../lib/page-data';
import './site.css';

export const revalidate = 300;

export default async function HomePage() {
  const data = await getPageData();
  const { hero, site } = data.content;
  const { shown, nav } = renderSections(data);

  return (
    <Shell content={data.content} nav={nav}>
      <section className={hero.image ? 'hero hero-photo' : 'hero'}>
        {hero.image ? <img className="hero-bg" src={hero.image} alt="" fetchPriority="high" /> : <Pitch />}
        <div className="wrap hero-row">
          <div className="hero-text">
            <h1>{hero.title || site.name}</h1>
            {hero.text && <p className="lines">{hero.text}</p>}
            <div className="actions">
              {hero.primaryLabel && hero.primaryLink && (
                <a className="btn" href={hero.primaryLink}>
                  {hero.primaryLabel}
                </a>
              )}
              {hero.secondaryLabel && hero.secondaryLink && (
                <a className="btn btn-line" href={hero.secondaryLink}>
                  {hero.secondaryLabel}
                </a>
              )}
            </div>
          </div>
          <img className="hero-logo" src={site.logo || '/img/logo.webp'} alt={`ตราสโมสร ${site.name}`} width="560" height="560" />
        </div>
      </section>
      <LiveStage />
      {shown.map(({ key, node }) => (
        <Fragment key={key}>{node}</Fragment>
      ))}
    </Shell>
  );
}
