import 'server-only';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BlobPreconditionFailedError, get, put } from '@vercel/blob';

/**
 * ที่เก็บไฟล์ของเว็บ บน Vercel ใช้ Blob store แบบ private
 * ตอนพัฒนาในเครื่องใช้โฟลเดอร์ .data
 */
const LOCAL_DIR = path.join(process.cwd(), '.data');

export class StoreConflictError extends Error {}
export class StoreMissingError extends Error {}

type StoredFile = { body: Uint8Array<ArrayBuffer>; contentType: string; etag: string };

function backend(): 'blob' | 'local' | 'none' {
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return 'blob';
  return process.env.VERCEL ? 'none' : 'local';
}

export const storeReady = () => backend() !== 'none';

const TYPES: Record<string, string> = {
  json: 'application/json',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const typeOf = (name: string) => TYPES[name.split('.').pop() ?? ''] ?? 'application/octet-stream';
const hash = (body: Uint8Array) => createHash('sha256').update(body).digest('hex');

export async function readStored(name: string): Promise<StoredFile | null> {
  switch (backend()) {
    case 'none':
      return null;
    case 'local':
      try {
        const body = new Uint8Array(await readFile(path.join(LOCAL_DIR, name)));
        return { body, contentType: typeOf(name), etag: hash(body) };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw error;
      }
    case 'blob': {
      const result = await get(name, { access: 'private', useCache: false });
      if (!result || result.statusCode !== 200) return null;
      const body = new Uint8Array(await new Response(result.stream).arrayBuffer());
      return { body, contentType: typeOf(name), etag: result.blob.etag };
    }
  }
}

/** etag: null หมายถึงต้องยังไม่มีไฟล์, undefined หมายถึงเขียนทับได้เลย */
export async function writeStored(
  name: string,
  body: string | Uint8Array<ArrayBuffer>,
  etag?: string | null,
): Promise<string> {
  const where = backend();
  if (where === 'none') throw new StoreMissingError();
  const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body;

  if (where === 'local') {
    if (etag !== undefined && ((await readStored(name))?.etag ?? null) !== etag) {
      throw new StoreConflictError();
    }
    const file = path.join(LOCAL_DIR, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
    return hash(bytes);
  }

  if (etag === null && (await readStored(name))) throw new StoreConflictError();
  try {
    const result = await put(name, Buffer.from(bytes), {
      access: 'private',
      contentType: typeOf(name),
      allowOverwrite: etag !== null,
      ...(etag ? { ifMatch: etag } : {}),
    });
    return result.etag;
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) throw new StoreConflictError();
    throw error;
  }
}
