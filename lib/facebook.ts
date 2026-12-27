import 'server-only';
import { cache } from 'react';
import { authConfig } from './auth';
import { decrypt, encrypt } from './crypto';
import { mapPhotos, mapPosts, mapVideos, absoluteUrl } from './facebook-map';
import { readStored, writeStored } from './store';

const GRAPH = 'https://graph.facebook.com/v26.0';
const FILE = 'facebook.json';

export type Connection = {
  pageId: string;
  pageName: string;
  token: string;
  /** วินาทีแบบ Unix, 0 คือไม่หมดอายุ, null คือไม่ทราบ */
  expiresAt: number | null;
};

export class GraphError extends Error {}

/** ข้อความผิดพลาดจะไม่มีโทเคนติดไปด้วย */
async function graph(
  path: string,
  params: Record<string, string>,
  init: RequestInit & { next?: { revalidate: number } } = { cache: 'no-store' },
): Promise<any> {
  let response: Response;
  try {
    response = await fetch(`${GRAPH}/${path}?${new URLSearchParams(params)}`, {
      ...init,
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new GraphError('ติดต่อ Facebook ไม่ได้ในขณะนี้');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error) {
    throw new GraphError(data?.error?.message ?? `Facebook ตอบกลับด้วยรหัส ${response.status}`);
  }
  return data;
}

export const getConnection = cache(async (): Promise<Connection | null> => {
  const config = authConfig();
  if (!config) return null;
  const stored = await readStored(FILE);
  if (!stored) return null;
  const { sealed } = JSON.parse(new TextDecoder().decode(stored.body));
  if (!sealed) return null;
  try {
    return JSON.parse(decrypt(sealed, config.secret));
  } catch {
    // AUTH_SECRET ถูกเปลี่ยน ต้องเชื่อมเพจใหม่
    return null;
  }
});

async function saveConnection(connection: Connection | null) {
  const config = authConfig();
  if (!config) throw new Error('auth is not configured');
  const sealed = connection ? encrypt(JSON.stringify(connection), config.secret) : null;
  await writeStored(FILE, JSON.stringify({ sealed }));
}

export const disconnect = () => saveConnection(null);

type ConnectInput = { token: string; appId?: string; appSecret?: string; pageId?: string };
type ConnectResult =
  | { connection: Connection }
  | { choose: { id: string; name: string }[] };

export async function connect(input: ConnectInput): Promise<ConnectResult> {
  let token = input.token;
  if (input.appId && input.appSecret) {
    const exchanged = await graph('oauth/access_token', {
      grant_type: 'fb_exchange_token',
      client_id: input.appId,
      client_secret: input.appSecret,
      fb_exchange_token: token,
    });
    token = exchanged.access_token;
  }

  // โทเคนผู้ใช้จะเห็นรายการเพจ ส่วนโทเคนของเพจเองจะเรียก accounts ไม่ได้
  const accounts = await graph('me/accounts', {
    fields: 'id,name,access_token',
    limit: '100',
    access_token: token,
  }).catch(() => null);

  let page: { id: string; name: string; access_token: string };
  if (accounts) {
    const pages: (typeof page)[] = accounts.data ?? [];
    if (pages.length === 0) {
      throw new GraphError('บัญชีนี้ไม่มีเพจที่ดูแลอยู่ หรือยังไม่ได้อนุญาต pages_show_list');
    }
    const picked = input.pageId ? pages.find((p) => p.id === input.pageId) : pages.length === 1 ? pages[0] : null;
    if (!picked) return { choose: pages.map(({ id, name }) => ({ id, name })) };
    page = picked;
  } else {
    const me = await graph('me', { fields: 'id,name', access_token: token });
    page = { id: me.id, name: me.name, access_token: token };
  }

  // ทดลองอ่านโพสต์จริงก่อนบันทึก เพื่อให้รู้ทันทีถ้าสิทธิ์ไม่พอ
  await graph(`${page.id}/posts`, { fields: 'id', limit: '1', access_token: page.access_token });
  const debug = await graph('debug_token', {
    input_token: page.access_token,
    access_token: page.access_token,
  }).catch(() => null);

  const connection: Connection = {
    pageId: page.id,
    pageName: page.name,
    token: page.access_token,
    expiresAt: debug?.data?.expires_at ?? null,
  };
  await saveConnection(connection);
  return { connection };
}

async function readEdge<T>(
  edge: string,
  params: Record<string, string>,
  map: (rows: any[]) => T[],
  revalidate: number,
): Promise<T[]> {
  const connection = await getConnection();
  if (!connection) return [];
  try {
    const data = await graph(
      `${connection.pageId}/${edge}`,
      { ...params, access_token: connection.token },
      { next: { revalidate } },
    );
    return map(data.data ?? []);
  } catch (error) {
    console.error(`Facebook ${edge}:`, (error as Error).message);
    return [];
  }
}

export const getPosts = cache(() =>
  readEdge(
    'posts',
    { fields: 'id,message,created_time,permalink_url,full_picture', limit: '30' },
    mapPosts,
    300,
  ),
);

export const getPhotos = cache(() =>
  readEdge('photos', { type: 'uploaded', fields: 'id,name,link,images', limit: '12' }, mapPhotos, 300),
);

export const getVideos = cache(() =>
  readEdge(
    'videos',
    { fields: 'id,title,description,permalink_url,created_time', limit: '6' },
    mapVideos,
    300,
  ),
);

export async function getPageLive(): Promise<{ title: string; url: string } | null> {
  const rows = await readEdge(
    'live_videos',
    { broadcast_status: '["LIVE"]', fields: 'id,title,status,permalink_url', limit: '5' },
    (data) => data.filter((row) => row.status === 'LIVE' && row.permalink_url),
    30,
  );
  return rows[0] ? { title: rows[0].title ?? '', url: absoluteUrl(rows[0].permalink_url) } : null;
}
