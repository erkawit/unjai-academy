import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { guard, jsonError } from '../../../../lib/auth';
import { connect, disconnect, getConnection, getPosts, GraphError } from '../../../../lib/facebook';
import { StoreMissingError } from '../../../../lib/store';

const input = z.object({
  token: z.string().trim().min(20, 'กรุณาวาง Access Token'),
  appId: z.string().trim().optional(),
  appSecret: z.string().trim().optional(),
  pageId: z.string().trim().optional(),
});

export async function GET(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;
  const connection = await getConnection();
  if (!connection) return Response.json({ connected: false });
  const { pageName, expiresAt } = connection;
  return Response.json({ connected: true, pageName, expiresAt, posts: await getPosts() });
}

export async function POST(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'ข้อมูลไม่ถูกต้อง', 422);
  try {
    const result = await connect(parsed.data);
    if ('choose' in result) return Response.json(result);
    revalidatePath('/', 'layout');
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof GraphError) return jsonError(`Facebook: ${error.message}`, 502);
    if (error instanceof StoreMissingError) return jsonError('ยังไม่ได้เชื่อมที่เก็บข้อมูล (Vercel Blob)', 503);
    throw error;
  }
}

export async function DELETE(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;
  await disconnect();
  revalidatePath('/', 'layout');
  return Response.json({ ok: true });
}
