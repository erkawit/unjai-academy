import { revalidatePath } from 'next/cache';
import { ZodError } from 'zod';
import { guard, jsonError } from '../../../../lib/auth';
import { parseContent } from '../../../../lib/content';
import { saveContent } from '../../../../lib/data';
import { StoreConflictError, StoreMissingError } from '../../../../lib/store';

export async function PUT(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  if (!body || !(typeof body.etag === 'string' || body.etag === null)) return jsonError('ข้อมูลไม่ถูกต้อง', 400);
  try {
    const content = parseContent(body.content);
    const etag = await saveContent(content, body.etag);
    revalidatePath('/', 'layout');
    return Response.json({ content, etag });
  } catch (error) {
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      return Response.json(
        { error: issue?.message ?? 'ข้อมูลไม่ถูกต้อง', path: issue?.path ?? [] },
        { status: 422 },
      );
    }
    if (error instanceof StoreConflictError) {
      return jsonError('มีการแก้ไขจากหน้าต่างอื่นก่อนหน้านี้ กรุณาโหลดหน้าใหม่แล้วแก้อีกครั้ง', 409);
    }
    if (error instanceof StoreMissingError) return jsonError('ยังไม่ได้เชื่อมที่เก็บข้อมูล (Vercel Blob)', 503);
    throw error;
  }
}
