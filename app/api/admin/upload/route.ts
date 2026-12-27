import { randomBytes } from 'node:crypto';
import { guard, jsonError } from '../../../../lib/auth';
import { imageExtension } from '../../../../lib/image-type';
import { StoreMissingError, writeStored } from '../../../../lib/store';

const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;

  const body = new Uint8Array(await request.arrayBuffer());
  if (body.byteLength > MAX_BYTES) return jsonError('รูปใหญ่เกิน 4 MB', 413);
  const extension = imageExtension(body);
  if (!extension) return jsonError('รองรับเฉพาะรูป JPG, PNG และ WebP', 415);

  const name = `${randomBytes(16).toString('hex')}.${extension}`;
  try {
    await writeStored(`media/${name}`, body);
  } catch (error) {
    if (error instanceof StoreMissingError) return jsonError('ยังไม่ได้เชื่อมที่เก็บข้อมูล (Vercel Blob)', 503);
    throw error;
  }
  return Response.json({ url: `/media/${name}` });
}
