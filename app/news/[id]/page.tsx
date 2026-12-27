import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NewsGrid } from '../../../components/NewsGrid';
import { renderSections } from '../../../components/sections';
import { Shell } from '../../../components/Shell';
import { firstLine, thaiDate } from '../../../lib/format';
import { getPageData } from '../../../lib/page-data';
import '../../site.css';

export const revalidate = 300;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ id: string }> };

async function find({ params }: Props) {
  const { id } = await params;
  const data = await getPageData();
  const item = data.content.news.items.find((entry) => entry.id === id && entry.published);
  if (!item) notFound();
  return { data, item };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { item } = await find(props);
  const description = firstLine(item.body, 160);
  return {
    title: item.title,
    description,
    openGraph: { title: item.title, description, type: 'article', ...(item.image ? { images: [item.image] } : {}) },
  };
}

export default async function ArticlePage(props: Props) {
  const { data, item } = await find(props);
  const more = data.feed.filter((entry) => entry.key !== item.id).slice(0, 3);
  return (
    <Shell content={data.content} nav={renderSections(data).nav}>
      <article className="band article">
        <div className="wrap">
          <p className="news-meta">{thaiDate(item.date)}</p>
          <h1 className="page-title">{item.title}</h1>
          {item.image && <img src={item.image} alt="" />}
          <div className="article-body lines">{item.body}</div>
        </div>
      </article>
      {more.length > 0 && (
        <section className="band band-mist">
          <div className="wrap">
            <div className="head-row">
              <h2>ข่าวอื่น</h2>
              <a href="/news">ดูข่าวทั้งหมด</a>
            </div>
            <NewsGrid items={more} />
          </div>
        </section>
      )}
    </Shell>
  );
}
