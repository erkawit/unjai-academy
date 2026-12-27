import type { Metadata } from 'next';
import { NewsGrid } from '../../components/NewsGrid';
import { renderSections } from '../../components/sections';
import { Shell } from '../../components/Shell';
import { getPageData } from '../../lib/page-data';
import '../site.css';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPageData();
  return { title: content.news.title };
}

export default async function NewsPage() {
  const data = await getPageData();
  return (
    <Shell content={data.content} nav={renderSections(data).nav}>
      <div className="band">
        <div className="wrap">
          <h1 className="page-title">{data.content.news.title}</h1>
          {data.feed.length > 0 ? <NewsGrid items={data.feed} /> : <p>ยังไม่มีข่าวในตอนนี้</p>}
        </div>
      </div>
    </Shell>
  );
}
