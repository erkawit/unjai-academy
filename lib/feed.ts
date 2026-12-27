import type { Content } from './content.ts';
import type { FacebookPost } from './facebook-map.ts';
import { bangkokDay, firstLine } from './format.ts';

export type FeedItem = {
  key: string;
  title: string;
  excerpt: string;
  date: string;
  image: string;
  href: string;
  external: boolean;
};

/** รวมข่าวที่เขียนในหลังบ้านกับโพสต์จากเพจ เรียงใหม่สุดก่อน */
export function buildFeed(content: Content, posts: FacebookPost[]): FeedItem[] {
  const own: FeedItem[] = content.news.items
    .filter((item) => item.published && item.title)
    .map((item) => ({
      key: item.id,
      title: item.title,
      excerpt: item.body.replace(/\s+/g, ' ').slice(0, 180),
      date: item.date,
      image: item.image,
      href: `/news/${item.id}`,
      external: false,
    }));

  const hidden = new Set(content.facebook.hiddenPostIds);
  const fromPage: FeedItem[] = content.facebook.showPosts
    ? posts
        .filter((post) => !hidden.has(post.id))
        .map((post) => ({
          key: post.id,
          title: firstLine(post.text) || 'ภาพกิจกรรมจากเพจ',
          excerpt: post.text.trim().split('\n').slice(1).join(' ').replace(/\s+/g, ' ').trim().slice(0, 180),
          date: bangkokDay(new Date(post.createdAt.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'))),
          image: post.image,
          href: post.url,
          external: true,
        }))
    : [];

  return [...own, ...fromPage].sort((a, b) => b.date.localeCompare(a.date));
}

type Match = Content['matches']['items'][number];

/** แยกนัดที่จะแข่งกับผลการแข่งขัน นัดที่ใส่สกอร์ครบถือว่าแข่งจบแล้ว */
export function splitMatches(items: Match[], today = bangkokDay()): { upcoming: Match[]; results: Match[] } {
  const dated = items.filter((match) => match.date && match.opponent);
  const done = (match: Match) => match.ourScore !== '' && match.theirScore !== '';
  const order = (match: Match) => `${match.date} ${match.time}`;
  return {
    upcoming: dated
      .filter((match) => !done(match) && match.date >= today)
      .sort((a, b) => order(a).localeCompare(order(b))),
    results: dated.filter(done).sort((a, b) => order(b).localeCompare(order(a))),
  };
}
