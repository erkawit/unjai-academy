import 'server-only';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { Pool } from 'pg';

/**
 * ที่เก็บไฟล์ของเว็บ (เนื้อหาและรูป) อยู่ในตาราง site_files ของ Postgres
 * ตอนพัฒนาในเครื่องที่ไม่มี DATABASE_URL จะใช้โฟลเดอร์ .data แทน
 */
const LOCAL_DIR = path.join(process.cwd(), '.data');

export class StoreConflictError extends Error {}
export class StoreMissingError extends Error {}

type Bytes = Uint8Array<ArrayBuffer>;
type StoredFile = { body: Bytes; contentType: string; etag: string };

export const storeReady = () => Boolean(process.env.DATABASE_URL) || !process.env.VERCEL;

let ready: Promise<Pool> | undefined;
/** เปิดการเชื่อมต่อและสร้างตารางครั้งเดียวต่อเซิร์ฟเวอร์ ถ้าล้มเหลวจะลองใหม่ในคำขอถัดไป */
function database(): Promise<Pool> {
  ready ??= (async () => {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 10_000 });
    // ฐานข้อมูลปิดการเชื่อมต่อที่ว่างอยู่ได้ตามปกติ ไม่ใช่เหตุให้เซิร์ฟเวอร์ล้ม
    pool.on('error', (error) => console.error('Postgres idle connection:', error.message));
    const exists = await pool.query("SELECT to_regclass('site_files') AS name");
    if (!exists.rows[0].name) {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS site_files (
          name text PRIMARY KEY,
          body bytea NOT NULL,
          etag text NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now()
        )`);
    }
    return pool;
  })();
  ready.catch(() => {
    ready = undefined;
  });
  return ready;
}

const TYPES: Record<string, string> = {
  json: 'application/json',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const typeOf = (name: string) => TYPES[name.split('.').pop() ?? ''] ?? 'application/octet-stream';
const hash = (body: Uint8Array) => createHash('sha256').update(body).digest('hex');

export async function readStored(name: string): Promise<StoredFile | null> {
  if (!storeReady()) return null;
  if (process.env.DATABASE_URL) {
    const { rows } = await (await database()).query('SELECT body, etag FROM site_files WHERE name = $1', [name]);
    return rows[0] ? { body: new Uint8Array(rows[0].body), contentType: typeOf(name), etag: rows[0].etag } : null;
  }
  try {
    const body = new Uint8Array(await readFile(path.join(LOCAL_DIR, name)));
    return { body, contentType: typeOf(name), etag: hash(body) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

const JSON_TAG = 'site-json';

/**
 * อ่านไฟล์ JSON ผ่านแคช ใช้กับหน้าเว็บที่คนเข้าดู ฐานข้อมูลจะได้พักเมื่อไม่มีการแก้ไข
 * หลังบันทึกต้องเรียก refreshSite
 */
export async function readCachedJson(name: string): Promise<unknown> {
  const read = async () => {
    const stored = await readStored(name);
    return stored && JSON.parse(new TextDecoder().decode(stored.body));
  };
  return process.env.DATABASE_URL ? unstable_cache(read, [name], { tags: [JSON_TAG] })() : read();
}

export function refreshSite() {
  revalidateTag(JSON_TAG, { expire: 0 });
  revalidatePath('/', 'layout');
}

/** etag: null หมายถึงต้องยังไม่มีไฟล์, undefined หมายถึงเขียนทับได้เลย */
export async function writeStored(name: string, body: string | Bytes, etag?: string | null): Promise<string> {
  if (!storeReady()) throw new StoreMissingError();
  const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body;
  const next = hash(bytes);

  if (process.env.DATABASE_URL) {
    const pool = await database();
    const values = [name, Buffer.from(bytes), next];
    const insert = 'INSERT INTO site_files (name, body, etag) VALUES ($1, $2, $3) ON CONFLICT (name)';
    // ตรวจและเขียนในคำสั่งเดียว สองหน้าต่างที่บันทึกพร้อมกันจึงทับกันไม่ได้
    const result =
      etag === undefined
        ? await pool.query(`${insert} DO UPDATE SET body = $2, etag = $3, updated_at = now()`, values)
        : etag === null
          ? await pool.query(`${insert} DO NOTHING`, values)
          : await pool.query(
              'UPDATE site_files SET body = $2, etag = $3, updated_at = now() WHERE name = $1 AND etag = $4',
              [...values, etag],
            );
    if (result.rowCount === 0) throw new StoreConflictError();
    return next;
  }

  if (etag !== undefined && ((await readStored(name))?.etag ?? null) !== etag) throw new StoreConflictError();
  const file = path.join(LOCAL_DIR, name);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, bytes);
  return next;
}
