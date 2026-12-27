import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultContent, isSafeLink, parseContent, SECTION_KEYS } from '../lib/content.ts';
import { createSession, decrypt, encrypt, verifySession } from '../lib/crypto.ts';
import { pageBoxUrl, videoEmbedUrl } from '../lib/embed.ts';
import { mapPhotos, mapPosts, mapVideos } from '../lib/facebook-map.ts';
import { buildFeed, splitMatches } from '../lib/feed.ts';
import { imageExtension } from '../lib/image-type.ts';

const SECRET = 's'.repeat(32);

test('session is bound to expiry, secret and password', () => {
  const token = createSession(SECRET, 'correct-password', 2000);
  assert.equal(verifySession(token, SECRET, 'correct-password', 1000), true);
  assert.equal(verifySession(token, SECRET, 'correct-password', 3000), false);
  assert.equal(verifySession(token, SECRET, 'changed-password', 1000), false);
  assert.equal(verifySession(token, 'x'.repeat(32), 'correct-password', 1000), false);
  assert.equal(verifySession(token.replace('2000', '9000'), SECRET, 'correct-password', 1000), false);
  assert.equal(verifySession('', SECRET, 'correct-password'), false);
});

test('sealed tokens round-trip and reject the wrong key', () => {
  const sealed = encrypt('EAAB-token', SECRET);
  assert.ok(!sealed.includes('EAAB'));
  assert.equal(decrypt(sealed, SECRET), 'EAAB-token');
  assert.throws(() => decrypt(sealed, 'x'.repeat(32)));
});

test('content rejects script links and fills in missing sections', () => {
  assert.equal(isSafeLink('javascript:alert(1)'), false);
  assert.equal(isSafeLink('//evil.example'), false);
  assert.equal(isSafeLink('#contact'), true);
  assert.throws(() => parseContent({ hero: { primaryLink: 'javascript:alert(1)' } }));
  assert.throws(() => parseContent({ contact: { facebook: 'data:text/html,x' } }));
  const content = parseContent({ layout: [{ key: 'staff', visible: false }, { key: 'staff' }] });
  assert.deepEqual(content.layout[0], { key: 'staff', visible: false });
  assert.deepEqual(content.layout.map((entry) => entry.key).sort(), [...SECTION_KEYS].sort());
});

test('video links become player addresses', () => {
  assert.equal(videoEmbedUrl('https://youtu.be/dQw4w9WgXcQ?t=3'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(videoEmbedUrl('https://www.youtube.com/live/dQw4w9WgXcQ'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.match(videoEmbedUrl('https://www.facebook.com/page/videos/123/')!, /plugins\/video\.php\?href=https%3A%2F%2Fwww\.facebook\.com%2Fpage%2Fvideos%2F123%2F/);
  assert.equal(videoEmbedUrl('https://facebook.com.evil.example/videos/1'), null);
  assert.equal(videoEmbedUrl('not a url'), null);
  assert.equal(pageBoxUrl('https://evil.example/facebook.com'), null);
});

test('Graph API rows are mapped', () => {
  assert.equal(mapPosts([{ id: '1' }, { id: '2', message: 'a', permalink_url: 'https://www.facebook.com/2' }]).length, 1);
  assert.equal(mapVideos([{ id: '3', permalink_url: '/page/videos/3/', description: 'one\ntwo' }])[0]!.url, 'https://www.facebook.com/page/videos/3/');
  assert.equal(mapVideos([{ id: '3', permalink_url: '/page/videos/3/', description: 'one\ntwo' }])[0]!.title, 'one');
  const images = [{ width: 2000, source: 'big' }, { width: 800, source: 'mid' }, { width: 200, source: 'small' }];
  assert.equal(mapPhotos([{ id: '4', images }, { id: '5' }])[0]!.src, 'mid');
});

test('feed merges own news with page posts, newest first', () => {
  const content = structuredClone(defaultContent);
  content.news.items = [
    { id: 'news-1', title: 'Own', date: '2026-12-10', image: '', body: '', published: true },
    { id: 'news-2', title: 'Draft', date: '2026-12-11', image: '', body: '', published: false },
  ];
  content.facebook.hiddenPostIds = ['hidden'];
  const post = (id: string, createdAt: string) => ({ id, text: `${id}\nmore`, createdAt, url: 'https://www.facebook.com/x', image: '' });
  // 18:30 UTC เป็นวันถัดไปแล้วตามเวลาไทย
  const feed = buildFeed(content, [post('late', '2026-12-10T18:30:00+0000'), post('hidden', '2026-12-20T00:00:00+0000')]);
  assert.deepEqual(feed.map((item) => [item.title, item.date]), [['late', '2026-12-11'], ['Own', '2026-12-10']]);
});

test('matches move to results once both scores are in', () => {
  const match = (date: string, ourScore = '', theirScore = '') => ({ date, time: '', team: '', opponent: 'x', competition: '', venue: '', ourScore, theirScore });
  const { upcoming, results } = splitMatches(
    [match('2026-12-30'), match('2026-12-28'), match('2026-12-01'), match('2026-12-02', '0', '0'), match('2026-12-05', '2', '1')],
    '2026-12-27',
  );
  assert.deepEqual(upcoming.map((m) => m.date), ['2026-12-28', '2026-12-30']);
  assert.deepEqual(results.map((m) => m.date), ['2026-12-05', '2026-12-02']);
});

test('image type comes from the bytes', () => {
  assert.equal(imageExtension(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(imageExtension(new TextEncoder().encode('<svg onload=alert(1)>')), null);
});
