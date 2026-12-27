import 'server-only';
import { cache } from 'react';
import { defaultContent, parseContent, type Content } from './content';
import { readStored, writeStored } from './store';

const FILE = 'content.json';

export async function loadContent(): Promise<{ content: Content; etag: string | null }> {
  const stored = await readStored(FILE);
  if (!stored) return { content: defaultContent, etag: null };
  return {
    content: parseContent(JSON.parse(new TextDecoder().decode(stored.body))),
    etag: stored.etag,
  };
}

export const getContent = cache(async () => (await loadContent()).content);

export const saveContent = (content: Content, etag: string | null) =>
  writeStored(FILE, JSON.stringify(content), etag);
