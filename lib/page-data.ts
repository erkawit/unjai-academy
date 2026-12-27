import 'server-only';
import { cache } from 'react';
import { getContent } from './data';
import { getPhotos, getPosts, getVideos } from './facebook';
import { buildFeed } from './feed';

export const getPageData = cache(async () => {
  const content = await getContent();
  const { showPosts, showPhotos, showVideos } = content.facebook;
  const [posts, photos, videos] = await Promise.all([
    showPosts ? getPosts() : [],
    showPhotos ? getPhotos() : [],
    showVideos ? getVideos() : [],
  ]);
  return { content, feed: buildFeed(content, posts), photos, videos };
});
